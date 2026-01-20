"use client";

import {
  AlertCircle,
  CheckCircle2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import type React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Resource {
  type: string;
  name: string;
  action: "create" | "update" | "delete" | "replace";
}

interface ResourcePreviewProps {
  resources: Resource[];
  success?: boolean;
  message?: string;
}

const actionIcons = {
  create: PlusCircle,
  update: RefreshCw,
  delete: MinusCircle,
  replace: RefreshCw,
};

const actionColors = {
  create: "text-green-600 dark:text-green-400",
  update: "text-blue-600 dark:text-blue-400",
  delete: "text-red-600 dark:text-red-400",
  replace: "text-yellow-600 dark:text-yellow-400",
};

const actionBadges = {
  create:
    "bg-green-600/10 text-green-600 dark:bg-green-400/10 dark:text-green-400",
  update: "bg-blue-600/10 text-blue-600 dark:bg-blue-400/10 dark:text-blue-400",
  delete: "bg-red-600/10 text-red-600 dark:bg-red-400/10 dark:text-red-400",
  replace:
    "bg-yellow-600/10 text-yellow-600 dark:bg-yellow-400/10 dark:text-yellow-400",
};

export const ResourcePreview: React.FC<ResourcePreviewProps> = ({
  resources,
  success = true,
  message,
}) => {
  const createCount = resources.filter((r) => r.action === "create").length;
  const updateCount = resources.filter((r) => r.action === "update").length;
  const deleteCount = resources.filter((r) => r.action === "delete").length;
  const replaceCount = resources.filter((r) => r.action === "replace").length;

  return (
    <Card className="my-4">
      <CardHeader>
        <div className="flex items-center gap-2">
          {success ? (
            <CheckCircle2 className="size-5 text-green-600 dark:text-green-400" />
          ) : (
            <XCircle className="size-5 text-red-600 dark:text-red-400" />
          )}
          <CardTitle className="text-base">Infrastructure Changes</CardTitle>
        </div>
        <CardDescription>
          {message || "Preview of resources that will be created or modified"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Summary */}
        <div className="mb-4 flex flex-wrap gap-2">
          {createCount > 0 && (
            <Badge className={actionBadges.create}>
              {createCount} to create
            </Badge>
          )}
          {updateCount > 0 && (
            <Badge className={actionBadges.update}>
              {updateCount} to update
            </Badge>
          )}
          {replaceCount > 0 && (
            <Badge className={actionBadges.replace}>
              {replaceCount} to replace
            </Badge>
          )}
          {deleteCount > 0 && (
            <Badge className={actionBadges.delete}>
              {deleteCount} to delete
            </Badge>
          )}
        </div>

        {/* Resource List */}
        <div className="space-y-2">
          {resources.map((resource, index) => {
            const Icon = actionIcons[resource.action];
            return (
              <div
                className="flex items-center gap-3 rounded-md border border-border bg-muted/30 p-3"
                key={index}
              >
                <Icon className={cn("size-4", actionColors[resource.action])} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">
                    {resource.name}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {resource.type}
                  </p>
                </div>
                <Badge
                  className={actionBadges[resource.action]}
                  variant="outline"
                >
                  {resource.action}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
