import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { user } from "../db/schema/auth";
import { protectedProcedure, router } from "../lib/trpc";

export const userRouter = router({
  // Update user (increment message count)
  updateUser: protectedProcedure
    .input(
      z.object({
        cost: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [currentUser] = await db
        .select()
        .from(user)
        .where(eq(user.id, ctx.session.user.id))
        .limit(1);

      if (!currentUser) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found",
        });
      }

      await db
        .update(user)
        .set({
          messageCount: (currentUser.messageCount || 0) + input.cost,
          updatedAt: new Date(),
        })
        .where(eq(user.id, ctx.session.user.id));

      return { success: true };
    }),

  // Get current user
  getCurrentUser: protectedProcedure.query(async ({ ctx }) => {
    const [currentUser] = await db
      .select()
      .from(user)
      .where(eq(user.id, ctx.session.user.id))
      .limit(1);

    if (!currentUser) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }

    return currentUser;
  }),

  resetUserQuota: protectedProcedure.mutation(async ({ ctx }) => {
    await db
      .update(user)
      .set({ messageCount: 0 })
      .where(eq(user.id, ctx.session.user.id));
  }),
});
