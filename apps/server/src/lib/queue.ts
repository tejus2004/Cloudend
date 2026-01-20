import { Queue } from "bullmq";
import IORedis from "ioredis";
import { initializeJobProgress } from "./job-progress";

export const connection = new IORedis(
  process.env.REDIS_URL || "redis://localhost:6379",
  {
    maxRetriesPerRequest: null,
  }
);

export const infrastructureQueue = new Queue("infrastructure", {
  connection,
});

export type JobData = {
  jobType: "preview" | "apply" | "destroy";
  requestId: string;
  userId: string;
};

export async function addInfrastructureJob(data: JobData) {
  try {
    console.log("[queue] Adding job to infrastructure queue:", data);

    // Initialize progress tracking immediately
    await initializeJobProgress(data.requestId, data.jobType);

    await infrastructureQueue.add(data.jobType, data, {
      removeOnComplete: true,
      removeOnFail: true,
    });
    console.log(
      `[queue] Successfully added job: ${data.jobType} - ${data.requestId}`
    );
  } catch (error) {
    console.error("[queue] Failed to add job to queue:", error);
  }
}
