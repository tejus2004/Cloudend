"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { trpc } from "@/utils/trpc";

interface JobProgressIndicatorProps {
  requestId: string;
  jobType: "preview" | "apply" | "destroy";
  onComplete?: () => void;
  onError?: (error: string) => void;
}

const stageLabels: Record<string, string> = {
  queued: "Job queued",
  workspace_creation: "Setting up workspace",
  dependency_install: "Installing dependencies",
  stack_creation: "Creating Pulumi stack",
  aws_config: "Configuring AWS credentials",
  plugin_install: "Installing plugins",
  running_preview: "Running preview",
  running_apply: "Deploying to AWS",
  running_destroy: "Destroying infrastructure",
  completed: "Completed",
  failed: "Failed",
  unknown: "Processing",
};

export function JobProgressIndicator({
  requestId,
  jobType,
  onComplete,
  onError,
}: JobProgressIndicatorProps) {
  const { data, isLoading } = useQuery(
    trpc.infrastructure.getJobProgress.queryOptions(
      { requestId },
      {
        refetchInterval: (query) => {
          const progress = query.state.data?.progress;
          // Stop polling when completed or failed
          if (
            progress?.status === "completed" ||
            progress?.status === "failed"
          ) {
            return false;
          }
          return 2000; // Poll every 2 seconds
        },
        enabled: !!requestId,
      }
    )
  );

  const progress = data?.progress;

  useEffect(() => {
    if (progress?.status === "completed") {
      onComplete?.();
    } else if (progress?.status === "failed" && progress.error) {
      onError?.(progress.error);
    }
  }, [progress?.status, progress?.error, onComplete, onError]);

  if (isLoading || !progress) {
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
        <div className="flex-1">
          <div className="font-medium text-sm">Initializing...</div>
          <div className="text-muted-foreground text-xs">
            Starting {jobType} job
          </div>
        </div>
      </div>
    );
  }

  const isCompleted = progress.status === "completed";
  const isFailed = progress.status === "failed";
  const isInProgress = progress.status === "in_progress";

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-4 transition-colors",
        isCompleted && "border-green-500/50 bg-green-500/5",
        isFailed && "border-destructive/50 bg-destructive/5",
        isInProgress && "border-primary/30 bg-primary/5"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        {isCompleted && (
          <CheckCircle2 className="size-5 text-green-600 dark:text-green-400" />
        )}
        {isFailed && <AlertCircle className="size-5 text-destructive" />}
        {isInProgress && (
          <Loader2 className="size-5 animate-spin text-primary" />
        )}
        <div className="flex-1">
          <div className="font-medium text-sm">
            {stageLabels[progress.stage] || progress.stage}
          </div>
          <div className="text-muted-foreground text-xs">
            {progress.message}
          </div>
        </div>
        <div className="font-semibold text-sm tabular-nums">
          {progress.progress}%
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            isCompleted && "bg-green-600 dark:bg-green-400",
            isFailed && "bg-destructive",
            isInProgress && "bg-primary"
          )}
          style={{ width: `${progress.progress}%` }}
        />
      </div>

      {/* Error Message */}
      {isFailed && progress.error && (
        <div className="rounded-md bg-destructive/10 p-3 text-destructive text-xs">
          <div className="font-medium">Error:</div>
          <div className="mt-1">{progress.error}</div>
        </div>
      )}

      {/* Completion Message */}
      {isCompleted && (
        <div className="text-green-700 text-xs dark:text-green-300">
          ✓ {jobType === "preview" && "Preview completed successfully"}
          {jobType === "apply" && "Infrastructure deployed successfully"}
          {jobType === "destroy" && "Infrastructure destroyed successfully"}
        </div>
      )}
    </div>
  );
}
