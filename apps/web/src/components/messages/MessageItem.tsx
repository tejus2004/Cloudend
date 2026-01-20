"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { Check, Copy, FileIcon, PenSquareIcon, RotateCw } from "lucide-react";
import React, { type Dispatch, type SetStateAction, useState } from "react";
import { toast } from "sonner";
import { useUsageStatus } from "@/hooks/use-usage-status";
import { cn, sanitizeText } from "@/lib/utils";
import type { Message } from "@/types";
import { queryClient, trpc } from "@/utils/trpc";
import { JobProgressIndicator } from "../chat/JobProgressIndicator";
import { CostEstimate } from "./CostEstimate";
import { DeploymentStatus } from "./DeploymentStatus";
import { InfrastructureCodeBlock } from "./InfrastructureCodeBlock";
import LoadingSkeleton from "./LoadingSkeleton";
import { MemoizedMarkdown } from "./MemoizedMarkdown";
import ReasoningBlock from "./ReasoningBlock";

interface Props {
  updateChat: () => void;
  setMessageToEdit: (message: Message) => void;
  setHandleRegenerate: React.Dispatch<
    React.SetStateAction<(() => Promise<void>) | undefined>
  >;
  setHiddenMessageIds: Dispatch<SetStateAction<Set<string>>>;
  message: UIMessage;
  regenerate: ({ messageId }: { messageId: string }) => void;
  status: "streaming" | "submitted" | "ready" | "error";
  chatId: string;
}

const MessageItem = ({
  updateChat,
  setMessageToEdit,
  setHandleRegenerate,
  message,
  regenerate,
  status,
  chatId,
  setHiddenMessageIds,
}: Props) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const [isRegenerating, setIsRegenerating] = useState(false);
  const { data: messageToRegenerate } = useQuery(
    trpc.chats.getMessagesByChatId.queryOptions({ chatId })
  );

  const { data: allMessages } = useQuery(
    trpc.chats.getMessagesByChatId.queryOptions({ chatId })
  );

  const deleteMessage = useMutation(
    trpc.chats.deleteMessage.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["chats"] });
      },
    })
  );

  const { canSend } = useUsageStatus();

  const reasoningPart = message.parts.find((part) => part.type === "reasoning");
  const otherParts = message.parts.filter((part) => part.type !== "reasoning");

  const getCleanTextContent = () => {
    const textParts = message.parts.filter((part) => part.type === "text");
    return textParts.map((part) => part.text).join(" ");
  };

  const handleCopy = async () => {
    const textContent = getCleanTextContent();
    if (textContent) {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRegenerate = async () => {
    try {
      setIsRegenerating(true);
      toast.success("Regenerating response");
      if (allMessages && messageToRegenerate) {
        const toRemoveIds = allMessages
          .filter(
            (msg) =>
              new Date(msg.createdAt) >
              new Date(messageToRegenerate[0].createdAt)
          )
          .map((msg) => msg.id);

        setHiddenMessageIds((prev) => {
          const updated = new Set(prev);
          for (const id of toRemoveIds) {
            updated.add(id);
          }
          return updated;
        });

        await Promise.all(
          toRemoveIds.map((id) => deleteMessage.mutateAsync({ id }))
        );
      }

      regenerate({ messageId: message.id });
      updateChat();
    } catch (error) {
      setIsRegenerating(false);
      console.log("Error in Regenerating response", (error as Error).message);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleEdit = () => {
    if (messageToRegenerate) {
      setMessageToEdit(messageToRegenerate[0]);
    }

    setHandleRegenerate(() => handleRegenerate);
  };

  if (message.parts.length === 0) return null;

  return (
    <div
      className={cn("group flex flex-col gap-1 py-2", isUser && "items-end")}
    >
      <div className={cn("w-full", isUser && "flex justify-end")}>
        <div
          className={cn(
            "relative whitespace-pre-wrap rounded-lg px-4 text-sm sm:text-[15px]",
            isUser
              ? "max-w-[300px] break-words bg-muted-foreground/5 py-2 font-medium md:max-w-md dark:bg-muted-foreground/15"
              : "w-full break-words bg-transparent"
          )}
        >
          {/* reasoning block */}
          {reasoningPart && (
            <div className="mb-4">
              <ReasoningBlock
                isStreaming={
                  reasoningPart.state === "streaming" &&
                  message.parts[message.parts.length - 1] === reasoningPart
                }
                reasoningText={reasoningPart.text}
              />
            </div>
          )}

          {otherParts.map((part, index) => {
            const key = `message-${message.id}-part-${index}`;
            const { type } = part;

            // Infrastructure Tools
            if (type === "tool-generate_infrastructure") {
              const { state, toolCallId } = part;
              switch (state) {
                case "input-available":
                  return (
                    <div key={toolCallId}>
                      <LoadingSkeleton type="infrastructure" />
                    </div>
                  );
                case "output-available": {
                  const { output } = part;
                  const infraOutput = output as {
                    code: string;
                    description: string;
                    estimatedCost: number;
                    resourceType: string;
                    resourceName: string;
                    requestId: string;
                  };
                  return (
                    <div key={toolCallId}>
                      <InfrastructureCodeBlock
                        code={infraOutput.code}
                        title={`${infraOutput.resourceType.toUpperCase()} - ${infraOutput.resourceName}`}
                      />
                      <CostEstimate
                        estimatedCost={infraOutput.estimatedCost}
                        resourceName={infraOutput.resourceName}
                        resourceType={infraOutput.resourceType}
                      />
                      <div className="my-2 rounded-md bg-muted/30 p-3">
                        <p className="text-muted-foreground text-sm">
                          {infraOutput.description}
                        </p>
                      </div>
                    </div>
                  );
                }
                case "output-error":
                  return (
                    <div className="mt-3" key={toolCallId}>
                      <p className="text-red-500 text-sm sm:text-[15px]">
                        Error generating infrastructure code.
                      </p>
                    </div>
                  );
              }
            }

            if (type === "tool-preview_infrastructure") {
              const { state, toolCallId, input } = part;
              switch (state) {
                case "input-available": {
                  const previewInput = input as { requestId: string };
                  return (
                    <div key={toolCallId}>
                      <JobProgressIndicator
                        jobType="preview"
                        requestId={previewInput.requestId}
                      />
                    </div>
                  );
                }
                case "output-available": {
                  const { output } = part;
                  const previewOutput = output as {
                    success: boolean;
                    message: string;
                    requestId: string;
                  };
                  return (
                    <div key={toolCallId}>
                      <JobProgressIndicator
                        jobType="preview"
                        requestId={previewOutput.requestId}
                      />
                    </div>
                  );
                }
                case "output-error":
                  return (
                    <div className="mt-3" key={toolCallId}>
                      <p className="text-red-500 text-sm sm:text-[15px]">
                        Error previewing infrastructure changes.
                      </p>
                    </div>
                  );
              }
            }

            if (type === "tool-apply_infrastructure") {
              const { state, toolCallId, input } = part;
              switch (state) {
                case "input-available": {
                  const applyInput = input as {
                    requestId: string;
                    confirmed: boolean;
                  };
                  return (
                    <div key={toolCallId}>
                      <JobProgressIndicator
                        jobType="apply"
                        onComplete={() => {
                          queryClient.invalidateQueries({
                            queryKey: ["infrastructure"],
                          });
                        }}
                        requestId={applyInput.requestId}
                      />
                    </div>
                  );
                }
                case "output-available": {
                  const { output } = part;
                  const applyOutput = output as {
                    success: boolean;
                    message: string;
                    requestId: string;
                  };
                  return (
                    <div key={toolCallId}>
                      <JobProgressIndicator
                        jobType="apply"
                        onComplete={() => {
                          queryClient.invalidateQueries({
                            queryKey: ["infrastructure"],
                          });
                        }}
                        requestId={applyOutput.requestId}
                      />
                    </div>
                  );
                }
                case "output-error":
                  return (
                    <div className="mt-3" key={toolCallId}>
                      <DeploymentStatus
                        message="Failed to deploy infrastructure."
                        status="failed"
                      />
                    </div>
                  );
              }
            }

            // Hide check_job_progress tool calls - they're internal monitoring
            if (type === "tool-check_job_progress") {
              return null; // Don't render anything for progress checks
            }

            if (type === "tool-get_resource_info") {
              const { state, toolCallId } = part;
              switch (state) {
                case "input-available":
                  return (
                    <div key={toolCallId}>
                      <LoadingSkeleton type="infrastructure" />
                    </div>
                  );
                case "output-available": {
                  const { output } = part;
                  const resourceOutput = output as {
                    success: boolean;
                    resources: Array<Record<string, unknown>>;
                    message: string;
                  };
                  return (
                    <div key={toolCallId}>
                      <div className="my-4 rounded-lg border border-border bg-muted/30 p-4">
                        <h4 className="mb-2 font-medium text-sm">
                          Resource Information
                        </h4>
                        <p className="mb-3 text-muted-foreground text-xs">
                          {resourceOutput.message}
                        </p>
                        {resourceOutput.resources.length > 0 && (
                          <div className="space-y-2">
                            {resourceOutput.resources.map(
                              (
                                resource: Record<string, unknown>,
                                idx: number
                              ) => (
                                <div
                                  className="rounded-md bg-background p-3 font-mono text-xs"
                                  key={idx}
                                >
                                  <pre>{JSON.stringify(resource, null, 2)}</pre>
                                </div>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
                case "output-error":
                  return (
                    <div className="mt-3" key={toolCallId}>
                      <p className="text-red-500 text-sm sm:text-[15px]">
                        Error fetching resource information.
                      </p>
                    </div>
                  );
              }
            }

            if (type === "text") {
              return isUser ? (
                <span key={key}>{part.text}</span>
              ) : (
                <MemoizedMarkdown
                  content={sanitizeText(part.text) ?? ""}
                  id={message.id}
                  key={key}
                />
              );
            }

            return null;
          })}
        </div>
      </div>
      <div
        className={cn(
          "mt-1 flex items-center gap-3 pl-4 text-muted-foreground transition-opacity duration-400 sm:opacity-0 sm:group-hover:opacity-100"
        )}
      >
        {isUser && (
          <button
            className="bg-transparent"
            disabled={status !== "ready" || isRegenerating || !canSend}
            onClick={handleEdit}
          >
            <PenSquareIcon className="size-3 sm:size-3.5" />
          </button>
        )}

        {isUser && (
          <button
            className="bg-transparent"
            disabled={status !== "ready" || isRegenerating || !canSend}
            onClick={handleRegenerate}
          >
            <RotateCw className="size-3 sm:size-3.5" />
          </button>
        )}

        <button className={cn("bg-transparent")} onClick={handleCopy}>
          {copied ? (
            <Check className="size-3.5 sm:size-3.5" />
          ) : (
            <Copy className="size-3 sm:size-3.5" />
          )}
        </button>
      </div>
    </div>
  );
};

export default MessageItem;
