"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { CreateUIMessage, UIMessage } from "ai";
import { motion } from "framer-motion";
import { ArrowUp, X } from "lucide-react";
import {
  type SetStateAction,
  startTransition,
  useEffect,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import type { z } from "zod";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useIsMobile } from "@/hooks/use-mobile";
import { useUsageStatus } from "@/hooks/use-usage-status";
import { cn } from "@/lib/utils";
import { chatInputSchema } from "@/schemas";
import type { Message } from "@/types";
import { trpc } from "@/utils/trpc";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

interface Props {
  chatId: string;
  status?: "streaming" | "submitted" | "ready" | "error";
  input: string;
  setInput: (value: string) => void;
  handleInitialSubmit?: () => void;
  updateChat: () => void;
  isHomepageCentered?: boolean;
  sendMessage: (message: UIMessage | CreateUIMessage<UIMessage>) => void;
  setMessageToEdit: React.Dispatch<SetStateAction<Message | null>>;
  messageToEdit: Message | null;
  handleRegenerate: (() => Promise<void>) | undefined;
  isCreatingChat?: boolean;
}

const ChatInput = ({
  chatId,
  status,
  input,
  setInput,
  handleInitialSubmit,
  updateChat,
  isHomepageCentered = false,
  sendMessage,
  messageToEdit,
  setMessageToEdit,
  handleRegenerate,
  isCreatingChat = false,
}: Props) => {
  const { canSend, isLoading } = useUsageStatus();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateMessage = useMutation(trpc.chats.updateMessage.mutationOptions());

  // Upload file utility function
  const uploadFile = async (file: File) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      return await response.json();
    } catch (error) {
      console.error("Upload error:", error);
      throw error;
    }
  };

  const form = useForm<z.infer<typeof chatInputSchema>>({
    resolver: zodResolver(chatInputSchema),
    defaultValues: {
      prompt: "",
    },
  });

  //file states
  const [isUploadingLongPrompt, setIsUploadingLongPrompt] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  const isMobile = useIsMobile();

  useEffect(() => {
    form.setValue("prompt", input, { shouldDirty: true, shouldTouch: true });
    if (input.length > 0) {
      form.setFocus("prompt");
    }
  }, [input, form]);

  useEffect(() => {
    if (
      messageToEdit &&
      messageToEdit.parts &&
      Array.isArray(messageToEdit.parts)
    ) {
      const text = messageToEdit.parts?.find(
        (part: UIMessage["parts"][number]) => part.type === "text"
      )?.text;

      if (text) {
        setInput(text);
        form.setValue("prompt", text, { shouldDirty: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messageToEdit]);

  const handleSubmit = async (
    message: UIMessage,
    fileKey: string | undefined
  ) => {
    if (isSubmitting) return; // Prevent multiple submissions

    setIsSubmitting(true);

    try {
      if (
        status === "streaming" ||
        status === "submitted" ||
        isUploadingFile ||
        isUploadingLongPrompt ||
        !canSend
      )
        return;

      if (messageToEdit) {
        //updateMessage
        await updateMessage.mutateAsync({
          messageId: messageToEdit.id,
          parts: message.parts as Array<{ type: string; text?: string }>,
        });

        //regenerate response
        handleRegenerate?.();

        setMessageToEdit(null);
        form.reset();
        setInput("");
        updateChat();
        return;
      }

      sendMessage(message);
      handleInitialSubmit?.();
      form.reset();
      setInput("");
      updateChat();
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = async (values: z.infer<typeof chatInputSchema>) => {
    if (isSubmitting) return; // Prevent multiple submissions

    const trimmed = values.prompt?.trim() ?? "";
    const hasFile = !!values.file?.url;

    if (!(trimmed || hasFile)) return;

    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;

    if (hasFile && wordCount <= 0) {
      toast.error("Prompt has to be at least 2 characters long");
      return;
    }

    if (hasFile && wordCount >= 800) {
      toast.error("Prompt cannot exceed 800 words");
      return;
    }

    // file and prompt
    if (hasFile) {
      const message: UIMessage = {
        id: uuidv4(),
        role: "user" as const,
        parts: [
          {
            type: "file",
            url: values.file!.url!,
            mediaType: values.file!.type!,
            filename: values.file!.name!,
          },
          {
            type: "text",
            text: trimmed,
          },
        ],
        metadata: {
          fileKey: values.file?.key,
        },
      };
      handleSubmit(message, values.file?.key);
      return;
    }

    // just prompt
    const message: UIMessage = {
      id: uuidv4(),
      role: "user" as const,
      parts: [{ type: "text", text: trimmed }],
    };
    handleSubmit(message, undefined);
  };

  const handleTextareaChange = async (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = e.target.value;
    form.setValue("prompt", value, { shouldDirty: true });
    setInput(value);

    const trimmed = value.trim();
    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
    const hasFile = !!form.getValues("file")?.url;

    const isLong = wordCount >= 800;

    //upload long prompt as text file
    if (!hasFile && isLong && !isUploadingLongPrompt) {
      try {
        form.setValue("prompt", "", { shouldDirty: true, shouldTouch: true });
        setInput("");

        setIsUploadingLongPrompt(true);
        toast.success("Uploading your prompt as text file...");

        const blob = new Blob([trimmed], { type: "text/plain" });
        const textFile = new File([blob], "long-prompt.txt", {
          type: "text/plain",
        });

        const uploadResult = await uploadFile(textFile);
        const url = uploadResult?.[0]?.data?.ufsUrl;
        const key = uploadResult?.[0]?.data?.key ?? "";

        if (!url) {
          toast.error("Could not upload the prompt file, please try again.");
          return;
        }

        form.setValue(
          "file",
          {
            name: "long-prompt.txt",
            url,
            key,
            type: "text/plain",
          },
          { shouldDirty: true }
        );
        toast.success("Prompt uploaded as text file");
      } catch (error) {
        console.error("Error uploading long prompt:", error);
        toast.error("Upload failed. Please try again.");
      } finally {
        setIsUploadingLongPrompt(false);
      }
    }
  };

  const isDisabled =
    status === "streaming" ||
    status === "submitted" ||
    isUploadingLongPrompt ||
    isUploadingFile;

  const watchedFile = form.watch("file");
  const hasFile = !!watchedFile?.url;

  const canSubmit =
    (!!form.watch("prompt")?.trim().length || hasFile) &&
    !isDisabled &&
    !isCreatingChat &&
    !isSubmitting;

  return (
    <div
      className={cn(
        "z-20 w-full rounded-b-2xl px-4",
        isHomepageCentered
          ? "relative"
          : "sticky inset-x-0 bottom-0 pt-0 sm:hidden"
      )}
    >
      <div className="relative mx-auto max-w-3xl">
        <Form {...form}>
          <form
            className="relative pb-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            {!(canSend || isLoading) && (
              <motion.div
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: 0.5,
                  },
                }}
                className="mb-4 flex items-center rounded-md bg-destructive p-2 text-background text-sm dark:text-foreground"
                initial={{
                  opacity: 0,
                  y: 5,
                }}
              >
                You have reached your messages limit for today.
              </motion.div>
            )}
            {messageToEdit && (
              <div className="flex justify-between rounded-2xl rounded-b-none bg-background/80 p-2">
                <p className="text-sm">Editing Mode</p>
                <button
                  className="inline-flex items-center justify-center p-1"
                  disabled={isUploadingFile || isUploadingLongPrompt}
                >
                  <X
                    className="size-4"
                    onClick={() => {
                      setMessageToEdit(null);
                      setInput("");
                      form.reset();
                    }}
                  />
                </button>
              </div>
            )}
            <div className="rounded-2xl bg-background/80 shadow-xs outline-2 outline-muted-foreground/10 dark:shadow-none">
              <FormField
                control={form.control}
                name="prompt"
                render={({ field }) => (
                  <FormItem className="gap-0">
                    <FormControl>
                      <Textarea
                        className={cn(
                          "max-h-32 w-full resize-none rounded-t-2xl border-0 px-4 pt-4 pb-8 text-sm shadow-none placeholder:text-muted-foreground placeholder:text-sm focus:outline-none focus:ring-0 sm:text-base sm:disabled:min-h-18",
                          (hasFile ||
                            isUploadingLongPrompt ||
                            isUploadingFile) &&
                            "rounded-t-none"
                        )}
                        {...field}
                        aria-label="Chat prompt"
                        onChange={handleTextareaChange}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.shiftKey &&
                            !isMobile &&
                            !isSubmitting
                          ) {
                            e.preventDefault();
                            form.handleSubmit(onSubmit)();
                          }
                        }}
                        placeholder="Type your message here..."
                        value={input}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex items-center justify-between rounded-b-2xl px-3 py-2.5 dark:bg-muted-foreground/7.5">
                <Button
                  aria-label="Send message"
                  className="rounded-full border-none disabled:bg-muted-foreground/40"
                  disabled={!canSubmit}
                  size="icon"
                  type="submit"
                  variant={"default"}
                >
                  <ArrowUp />
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default ChatInput;
