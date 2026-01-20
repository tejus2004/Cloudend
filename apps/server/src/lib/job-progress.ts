import { connection } from "./queue";

export interface JobProgress {
  requestId: string;
  stage: string;
  message: string;
  progress: number; // 0-100
  status: "queued" | "in_progress" | "completed" | "failed";
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

/**
 * Get the Redis key for a job's progress
 */
function getProgressKey(requestId: string): string {
  return `job:progress:${requestId}`;
}

/**
 * Initialize job progress when it's queued
 */
export async function initializeJobProgress(
  requestId: string,
  jobType: string
): Promise<void> {
  const progress: JobProgress = {
    requestId,
    stage: "queued",
    message: `${jobType} job queued`,
    progress: 0,
    status: "queued",
    startedAt: new Date().toISOString(),
  };

  await connection.setex(
    getProgressKey(requestId),
    3600, // Expire after 1 hour
    JSON.stringify(progress)
  );
}

/**
 * Update job progress at various stages
 */
export async function updateJobProgress(
  requestId: string,
  update: Partial<JobProgress>
): Promise<void> {
  const key = getProgressKey(requestId);
  const existing = await connection.get(key);

  if (!existing) {
    console.warn(
      `[job-progress] No existing progress found for ${requestId}, creating new`
    );
    await initializeJobProgress(requestId, "unknown");
  }

  const current: JobProgress = existing
    ? JSON.parse(existing)
    : {
        requestId,
        stage: "unknown",
        message: "",
        progress: 0,
        status: "in_progress",
      };

  const updated: JobProgress = {
    ...current,
    ...update,
    requestId, // Always keep the requestId
  };

  await connection.setex(
    key,
    3600, // Extend expiry
    JSON.stringify(updated)
  );

  console.log(
    `[job-progress] ${requestId}: ${updated.progress}% - ${updated.stage} - ${updated.message}`
  );
}

/**
 * Get current job progress
 */
export async function getJobProgress(
  requestId: string
): Promise<JobProgress | null> {
  const key = getProgressKey(requestId);
  const data = await connection.get(key);

  if (!data) {
    return null;
  }

  return JSON.parse(data);
}

/**
 * Mark job as completed
 */
export async function completeJobProgress(
  requestId: string,
  message = "Job completed successfully"
): Promise<void> {
  await updateJobProgress(requestId, {
    stage: "completed",
    message,
    progress: 100,
    status: "completed",
    completedAt: new Date().toISOString(),
  });

  // Keep the progress for 5 minutes after completion
  const key = getProgressKey(requestId);
  await connection.expire(key, 300);
}

/**
 * Mark job as failed
 */
export async function failJobProgress(
  requestId: string,
  error: string
): Promise<void> {
  await updateJobProgress(requestId, {
    stage: "failed",
    message: "Job failed",
    status: "failed",
    error,
    completedAt: new Date().toISOString(),
  });

  // Keep the progress for 5 minutes after failure
  const key = getProgressKey(requestId);
  await connection.expire(key, 300);
}

/**
 * Clean up job progress (manual cleanup if needed)
 */
export async function cleanupJobProgress(requestId: string): Promise<void> {
  const key = getProgressKey(requestId);
  await connection.del(key);
}
