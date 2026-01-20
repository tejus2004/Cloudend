"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Filter,
  Loader2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { trpc } from "@/utils/trpc";
import { InfrastructureCodeBlock } from "../messages/InfrastructureCodeBlock";
import { Badge } from "../ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Skeleton } from "../ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";

type InfrastructureRequest = {
  id: string;
  chatId: string;
  userQuery: string;
  resourceName?: string | null;
  resourceType?: string | null;
  generatedCode?: string | null;
  previewOutput?: string | null;
  appliedResources?: string[] | null;
  estimatedCost?: number | null;
  status: string;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
};

function formatDate(ts: string) {
  try {
    const date = new Date(ts);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  } catch {
    return { date: "", time: "" };
  }
}

const statusConfig = {
  generating: {
    icon: Loader2,
    label: "Generating",
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-600/10",
    iconClass: "animate-spin",
  },
  previewing: {
    icon: Clock,
    label: "Previewing",
    color: "text-yellow-600 dark:text-yellow-400",
    bg: "bg-yellow-600/10",
    iconClass: "",
  },
  preview_ready: {
    icon: Clock,
    label: "Preview Ready",
    color: "text-yellow-600 dark:text-yellow-400",
    bg: "bg-yellow-600/10",
    iconClass: "",
  },
  awaiting_approval: {
    icon: Clock,
    label: "Awaiting Approval",
    color: "text-yellow-600 dark:text-yellow-400",
    bg: "bg-yellow-600/10",
    iconClass: "",
  },
  deploying: {
    icon: Loader2,
    label: "Deploying",
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-600/10",
    iconClass: "animate-spin",
  },
  deployed: {
    icon: CheckCircle2,
    label: "Deployed",
    color: "text-green-600 dark:text-green-400",
    bg: "bg-green-600/10",
    iconClass: "",
  },
  failed: {
    icon: XCircle,
    label: "Failed",
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-600/10",
    iconClass: "",
  },
};

// Default fallback configuration for unknown status values
const defaultStatusConfig = {
  icon: Clock,
  label: "Unknown",
  color: "text-gray-600 dark:text-gray-400",
  bg: "bg-gray-600/10",
  iconClass: "",
};

const History = () => {
  const [statusFilter, setStatusFilter] = useState<string | undefined>(
    undefined
  );
  const { data: requests, isLoading } = useQuery(
    trpc.infrastructure.getInfrastructureHistory.queryOptions({
      status: statusFilter,
    })
  );

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  );

  // Fetch detailed request data when a request is selected
  const { data: selectedRequest, isLoading: isLoadingRequest } = useQuery(
    trpc.infrastructure.getRequestById.queryOptions(
      { requestId: selectedRequestId! },
      { enabled: !!selectedRequestId }
    )
  );

  const filterOptions = [
    { value: undefined, label: "All" },
    { value: "deployed", label: "Deployed" },
    { value: "failed", label: "Failed" },
    { value: "generating", label: "Generating" },
    { value: "deploying", label: "Deploying" },
    { value: "previewing", label: "Previewing" },
    { value: "preview_ready", label: "Preview Ready" },
  ];

  return (
    <main className="w-full">
      <section className="px-4 md:px-6">
        <div className="flex items-center justify-between pt-8 pb-4">
          <h1 className="text-pretty font-semibold text-2xl md:text-3xl">
            Infrastructure History
          </h1>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Tabs
              className="w-auto"
              onValueChange={(v: string) =>
                setStatusFilter(v === "all" ? undefined : v)
              }
              value={statusFilter || "all"}
            >
              <TabsList>
                {filterOptions.map((option) => (
                  <TabsTrigger
                    className="text-xs"
                    key={option.value || "all"}
                    value={option.value || "all"}
                  >
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>
        <p className="pb-4 text-muted-foreground text-sm">
          View and manage all your infrastructure deployments
        </p>
      </section>

      {isLoading && (
        <div className="space-y-3 px-4 md:px-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton className="h-24 w-full rounded-lg" key={i} />
          ))}
        </div>
      )}

      {!isLoading && (!requests || requests.length === 0) && (
        <div className="px-4 md:px-6">
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-muted-foreground">
              No infrastructure deployments yet. Start a chat to create your
              first AWS resource!
            </p>
          </div>
        </div>
      )}

      {!isLoading && requests && requests.length > 0 && (
        <motion.div
          animate="show"
          className="space-y-3 px-4 md:px-6"
          initial="hidden"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.05 },
            },
          }}
        >
          {requests.map((request) => {
            const config =
              statusConfig[request.status as keyof typeof statusConfig] ||
              defaultStatusConfig;
            const Icon = config.icon;
            const formatted = formatDate(request.createdAt);

            return (
              <motion.div
                className="group cursor-pointer rounded-lg border border-border p-4 transition-colors hover:bg-muted/30"
                key={request.id}
                onClick={() => setSelectedRequestId(request.id)}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0 },
                }}
              >
                <div className="flex items-start gap-4">
                  <div className={cn("rounded-md p-2", config.bg)}>
                    <Icon
                      className={cn("size-5", config.color, config.iconClass)}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <h3 className="truncate font-semibold text-sm">
                        {request.resourceName || "Unnamed Resource"}
                      </h3>
                      {request.resourceType && (
                        <Badge className="text-xs" variant="outline">
                          {request.resourceType.toUpperCase()}
                        </Badge>
                      )}
                      <Badge className={cn("text-xs", config.bg, config.color)}>
                        {config.label}
                      </Badge>
                    </div>
                    <p className="mb-2 line-clamp-2 text-muted-foreground text-sm">
                      {request.userQuery}
                    </p>
                    <div className="flex items-center gap-4 text-muted-foreground text-xs">
                      <div className="flex items-center gap-1">
                        <Calendar className="size-3" />
                        {formatted.date} at {formatted.time}
                      </div>
                      {request.estimatedCost !== undefined && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="size-3" />$
                          {request.estimatedCost?.toFixed(2)}/mo
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Detail Modal */}
      {selectedRequestId && (
        <Dialog
          onOpenChange={(open: boolean) => !open && setSelectedRequestId(null)}
          open={!!selectedRequestId}
        >
          <DialogTitle>Request Details</DialogTitle>
          <DialogContent className="max-h-[80vh] min-w-3xl max-w-4xl overflow-y-auto">
            {isLoadingRequest ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="size-6 animate-spin" />
                <span className="ml-2">Loading request details...</span>
              </div>
            ) : selectedRequest ? (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <DialogTitle>
                      {selectedRequest.resourceName || "Infrastructure Request"}
                    </DialogTitle>
                    {selectedRequest.resourceType && (
                      <Badge variant="outline">
                        {selectedRequest.resourceType.toUpperCase()}
                      </Badge>
                    )}
                  </div>
                  <DialogDescription>
                    {selectedRequest.userQuery}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  {/* Status */}
                  <div className="flex items-center gap-2">
                    {(() => {
                      const config =
                        statusConfig[
                          selectedRequest.status as keyof typeof statusConfig
                        ] || defaultStatusConfig;
                      const Icon = config.icon;
                      return (
                        <>
                          <Icon
                            className={cn(
                              "size-4",
                              config.color,
                              config.iconClass
                            )}
                          />
                          <span className="font-medium text-sm">
                            {config.label}
                          </span>
                        </>
                      );
                    })()}
                  </div>

                  {/* Generated Code */}
                  {selectedRequest.generatedCode && (
                    <InfrastructureCodeBlock
                      code={selectedRequest.generatedCode}
                      title="Generated Pulumi Code"
                    />
                  )}

                  {/* Preview Output */}
                  {selectedRequest.previewOutput && (
                    <div>
                      <h4 className="mb-2 font-medium text-sm">
                        Preview Output
                      </h4>
                      <div className="whitespace-pre-wrap rounded-md bg-muted/30 p-3 font-mono text-xs">
                        {selectedRequest.previewOutput}
                      </div>
                    </div>
                  )}

                  {/* Applied Resources */}
                  {selectedRequest.appliedResources &&
                    selectedRequest.appliedResources.length > 0 && (
                      <div>
                        <h4 className="mb-2 font-medium text-sm">
                          Deployed Resources
                        </h4>
                        <div className="space-y-1">
                          {selectedRequest.appliedResources.map(
                            (resource, idx) => (
                              <div
                                className="flex items-center gap-2 rounded-md bg-muted/30 p-2 font-mono text-xs"
                                key={idx}
                              >
                                <CheckCircle2 className="size-3 flex-shrink-0 text-green-600 dark:text-green-400" />
                                <span className="truncate">{resource}</span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {/* Error Message */}
                  {selectedRequest.errorMessage && (
                    <div className="rounded-md border border-red-600/20 bg-red-600/10 p-3">
                      <h4 className="mb-1 font-medium text-red-600 text-sm dark:text-red-400">
                        Error
                      </h4>
                      <p className="text-muted-foreground text-xs">
                        {selectedRequest.errorMessage}
                      </p>
                    </div>
                  )}

                  {/* Metadata */}
                  <div className="grid grid-cols-2 gap-4 border-border border-t pt-2">
                    <div>
                      <p className="text-muted-foreground text-xs">Created</p>
                      <p className="font-medium text-sm">
                        {formatDate(selectedRequest.createdAt).date} at{" "}
                        {formatDate(selectedRequest.createdAt).time}
                      </p>
                    </div>
                    {selectedRequest.estimatedCost !== undefined && (
                      <div>
                        <p className="text-muted-foreground text-xs">
                          Estimated Cost
                        </p>
                        <p className="font-medium text-sm">
                          ${selectedRequest.estimatedCost?.toFixed(2)}/month
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center p-8">
                <p className="text-muted-foreground">
                  Failed to load request details.
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
};

export default History;
