"use client";

import { AlertCircle, CheckCircle2, Loader2, XCircle } from "lucide-react";
import type React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface DeploymentStatusProps {
  status: "deploying" | "success" | "failed" | "pending";
  message?: string;
  resources?: string[];
  progress?: number;
}

export const DeploymentStatus: React.FC<DeploymentStatusProps> = ({
  status,
  message,
  resources = [],
  progress,
}) => {
  const statusConfig = {
    deploying: {
      icon: Loader2,
      title: "Deploying Infrastructure",
      color: "text-blue-600 dark:text-blue-400",
      iconClass: "animate-spin",
    },
    success: {
      icon: CheckCircle2,
      title: "Deployment Successful",
      color: "text-green-600 dark:text-green-400",
      iconClass: "",
    },
    failed: {
      icon: XCircle,
      title: "Deployment Failed",
      color: "text-red-600 dark:text-red-400",
      iconClass: "",
    },
    pending: {
      icon: AlertCircle,
      title: "Awaiting Confirmation",
      color: "text-yellow-600 dark:text-yellow-400",
      iconClass: "",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Card className="my-4">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className={`size-5 ${config.color} ${config.iconClass}`} />
          <CardTitle className="text-base">{config.title}</CardTitle>
        </div>
        <CardDescription>
          {message || `Infrastructure deployment is ${status}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status === "deploying" && progress !== undefined && (
          <div className="mb-4">
            <Progress className="h-2" value={progress} />
            <p className="mt-2 text-muted-foreground text-xs">
              {progress}% complete
            </p>
          </div>
        )}

        {resources.length > 0 && status === "success" && (
          <div className="space-y-2">
            <p className="font-medium text-foreground text-sm">
              Deployed Resources:
            </p>
            <div className="space-y-1">
              {resources.map((resource, index) => (
                <div
                  className="flex items-center gap-2 rounded-md bg-muted/30 p-2 font-mono text-xs"
                  key={index}
                >
                  <CheckCircle2 className="size-3 flex-shrink-0 text-green-600 dark:text-green-400" />
                  <span className="truncate">{resource}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
