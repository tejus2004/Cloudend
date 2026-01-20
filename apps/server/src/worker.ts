import "dotenv/config";
import type { Job } from "bullmq";
import { Worker } from "bullmq";
import {
  getActiveAwsCredentials,
  getInfrastructureRequestById,
  updateInfrastructureRequest,
} from "./lib/infrastructure";
import { completeJobProgress, failJobProgress } from "./lib/job-progress";
import {
  applyInfrastructure,
  destroyInfrastructure,
  previewInfrastructure,
} from "./lib/pulumi/executor";
import { connection, infrastructureQueue, type JobData } from "./lib/queue";

async function startWorker() {
  if (process.env.NODE_ENV !== "production") {
    console.log("[worker] Cleaning queue for development environment...");
    await infrastructureQueue.clean(0, 1000, "active");
    await infrastructureQueue.clean(0, 1000, "wait");
    await infrastructureQueue.clean(0, 1000, "completed");
    await infrastructureQueue.clean(0, 1000, "failed");
    console.log("[worker] Queue cleaned.");
  }

  const worker = new Worker<JobData>(
    "infrastructure",
    async (job: Job<JobData>) => {
      const { jobType, requestId, userId } = job.data;
      console.log(
        `[worker] Processing job: ${jobType} for request ${requestId}`
      );

      try {
        const request = await getInfrastructureRequestById(userId, requestId);
        if (!request) {
          throw new Error(
            `Infrastructure request ${requestId} not found for user ${userId}`
          );
        }

        const credentials = await getActiveAwsCredentials(userId);
        if (!credentials) {
          throw new Error(`AWS credentials not found for user ${userId}`);
        }

        if (jobType === "preview") {
          await updateInfrastructureRequest(requestId, {
            status: "previewing",
          });
          const result = await previewInfrastructure(
            {
              projectName: `infra-${requestId}`,
              stackName: "dev",
              region: credentials.region,
              accessKeyId: credentials.accessKeyId,
              secretAccessKey: credentials.secretAccessKey,
              userId,
              requestId,
            },
            request.generatedCode!
          );
          await updateInfrastructureRequest(requestId, {
            status: result.success ? "preview_ready" : "failed",
            previewOutput: result.preview,
            errorMessage: result.error,
          });

          if (result.success) {
            await completeJobProgress(
              requestId,
              "Preview completed successfully"
            );
          } else {
            await failJobProgress(requestId, result.error || "Preview failed");
          }
        } else if (jobType === "apply") {
          await updateInfrastructureRequest(requestId, { status: "deploying" });
          const result = await applyInfrastructure(
            {
              projectName: `infra-${requestId}`,
              stackName: "dev",
              region: credentials.region,
              accessKeyId: credentials.accessKeyId,
              secretAccessKey: credentials.secretAccessKey,
              userId,
              requestId,
            },
            request.generatedCode!
          );
          await updateInfrastructureRequest(requestId, {
            status: result.success ? "deployed" : "failed",
            appliedResources: result.resources,
            errorMessage: result.error,
          });

          if (result.success) {
            await completeJobProgress(
              requestId,
              "Infrastructure deployed successfully"
            );
          } else {
            await failJobProgress(
              requestId,
              result.error || "Deployment failed"
            );
          }
        } else if (jobType === "destroy") {
          await updateInfrastructureRequest(requestId, {
            status: "destroying",
          });
          const result = await destroyInfrastructure(
            {
              projectName: `infra-${requestId}`,
              stackName: "dev",
              region: credentials.region,
              accessKeyId: credentials.accessKeyId,
              secretAccessKey: credentials.secretAccessKey,
              userId,
              requestId,
            },
            request.generatedCode!
          );
          await updateInfrastructureRequest(requestId, {
            status: result.success ? "destroyed" : "failed",
            errorMessage: result.error,
          });

          if (result.success) {
            await completeJobProgress(
              requestId,
              "Infrastructure destroyed successfully"
            );
          } else {
            await failJobProgress(requestId, result.error || "Destroy failed");
          }
        }
        console.log(
          `[worker] Finished job: ${jobType} for request ${requestId}`
        );
      } catch (error) {
        console.error("[worker] Error processing job:", error);
        await updateInfrastructureRequest(requestId, {
          status: "failed",
          errorMessage: (error as Error).message,
        });
        await failJobProgress(requestId, (error as Error).message);
      }
    },
    { connection }
  );

  worker.on("completed", (job) => {
    console.log(`[worker] Job ${job.id} has completed`);
  });

  worker.on("failed", (job, err) => {
    console.error(`[worker] Job ${job?.id} has failed with ${err.message}`);
  });

  console.log("[worker] Infrastructure worker started");
}

startWorker();
