import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { infrastructureRequests } from "../db/schema/chats";
import { getJobProgress } from "../lib/job-progress";
import { addInfrastructureJob } from "../lib/queue";
import { protectedProcedure, router } from "../lib/trpc";

export const infrastructureRouter = router({
  // Get infrastructure request by ID
  getRequestById: protectedProcedure
    .input(z.object({ requestId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [request] = await db
        .select()
        .from(infrastructureRequests)
        .where(
          and(
            eq(infrastructureRequests.id, input.requestId),
            eq(infrastructureRequests.userId, ctx.session.user.id)
          )
        )
        .limit(1);

      return request || null;
    }),

  // Get user's infrastructure history
  getInfrastructureHistory: protectedProcedure
    .input(
      z.object({
        status: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      let query = db
        .select()
        .from(infrastructureRequests)
        .where(eq(infrastructureRequests.userId, ctx.session.user.id))
        .orderBy(desc(infrastructureRequests.createdAt));

      if (input.status) {
        query = db
          .select()
          .from(infrastructureRequests)
          .where(
            and(
              eq(infrastructureRequests.userId, ctx.session.user.id),
              eq(infrastructureRequests.status, input.status)
            )
          )
          .orderBy(desc(infrastructureRequests.createdAt));
      }

      const requests = await query;
      return requests;
    }),

  // Delete infrastructure request
  deleteRequest: protectedProcedure
    .input(z.object({ requestId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [request] = await db
        .select()
        .from(infrastructureRequests)
        .where(
          and(
            eq(infrastructureRequests.id, input.requestId),
            eq(infrastructureRequests.userId, ctx.session.user.id)
          )
        )
        .limit(1);

      if (!request) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Request not found",
        });
      }

      await db
        .delete(infrastructureRequests)
        .where(eq(infrastructureRequests.id, input.requestId));

      return { success: true };
    }),

  // Execute Pulumi preview with real Pulumi automation
  executePulumiPreview: protectedProcedure
    .input(
      z.object({
        requestId: z.string().uuid(),
        pulumiCode: z.string(),
        region: z.string(),
        accessKeyId: z.string(),
        secretAccessKey: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Add a preview job to the queue
      await addInfrastructureJob({
        jobType: "preview",
        requestId: input.requestId,
        userId: ctx.session.user.id,
      });

      return {
        success: true,
        message: "Pulumi preview initiated in the background.",
      };
    }),

  // Get cumulative dashboard data
  getDashboardData: protectedProcedure.query(async ({ ctx }) => {
    const requests = await db
      .select({
        id: infrastructureRequests.id,
        resourceName: infrastructureRequests.resourceName,
        resourceType: infrastructureRequests.resourceType,
        status: infrastructureRequests.status,
        appliedResources: infrastructureRequests.appliedResources,
        estimatedCost: infrastructureRequests.estimatedCost,
        createdAt: infrastructureRequests.createdAt,
      })
      .from(infrastructureRequests)
      .where(
        and(
          eq(infrastructureRequests.userId, ctx.session.user.id),
          eq(infrastructureRequests.status, "deployed")
        )
      )
      .orderBy(desc(infrastructureRequests.createdAt));

    // Aggregate resources by type
    const resourcesByType: Record<string, any[]> = {};
    let totalCost = 0;
    let totalResources = 0;

    requests.forEach((request) => {
      if (request.appliedResources && request.appliedResources.length > 0) {
        request.appliedResources.forEach((resource) => {
          // Extract resource type from resource string (e.g., "aws:s3/bucket:Bucket" -> "s3")
          const resourceTypeMatch = resource.match(/aws:([^/]+)\//);
          const resourceType = resourceTypeMatch
            ? resourceTypeMatch[1]
            : "other";

          if (!resourcesByType[resourceType]) {
            resourcesByType[resourceType] = [];
          }
          resourcesByType[resourceType].push({
            name: request.resourceName || "Unnamed Resource",
            resource,
            createdAt: request.createdAt,
            estimatedCost: request.estimatedCost,
          });
          totalResources++;
        });
      }

      if (request.estimatedCost) {
        totalCost += request.estimatedCost;
      }
    });

    return {
      totalResources,
      totalCost,
      resourcesByType,
      requests: requests.length,
    };
  }),

  // Execute Pulumi apply with real Pulumi automation
  executePulumiApply: protectedProcedure
    .input(
      z.object({
        requestId: z.string().uuid(),
        pulumiCode: z.string(),
        region: z.string(),
        accessKeyId: z.string(),
        secretAccessKey: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Add an apply job to the queue
      await addInfrastructureJob({
        jobType: "apply",
        requestId: input.requestId,
        userId: ctx.session.user.id,
      });
      return {
        success: true,
        message: "Pulumi deployment initiated in the background.",
      };
    }),

  // Destroy infrastructure
  destroyInfrastructure: protectedProcedure
    .input(z.object({ requestId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Add a destroy job to the queue
      await addInfrastructureJob({
        jobType: "destroy",
        requestId: input.requestId,
        userId: ctx.session.user.id,
      });

      return {
        success: true,
        message: "Infrastructure destruction initiated in the background.",
      };
    }),

  // Get job progress for real-time updates
  getJobProgress: protectedProcedure
    .input(z.object({ requestId: z.uuid() }))
    .query(async ({ ctx, input }) => {
      // Verify the request belongs to the user
      const [request] = await db
        .select()
        .from(infrastructureRequests)
        .where(
          and(
            eq(infrastructureRequests.id, input.requestId),
            eq(infrastructureRequests.userId, ctx.session.user.id)
          )
        )
        .limit(1);

      if (!request) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Request not found",
        });
      }

      // Get progress from Redis
      const progress = await getJobProgress(input.requestId);

      return {
        dbStatus: request.status,
        progress: progress || {
          requestId: input.requestId,
          stage: "unknown",
          message: "No progress information available",
          progress: 0,
          status: "queued" as const,
        },
      };
    }),
});
