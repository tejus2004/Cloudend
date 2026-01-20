"use client";

import type { UIMessage } from "ai";
import { usePathname } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";
import MessageItem from "./MessageItem";
import Thinking from "./Thinking";

interface Props {
  updateChat: () => void;
  setMessageToEdit: (message: Message) => void;
  setHandleRegenerate: React.Dispatch<
    React.SetStateAction<(() => Promise<void>) | undefined>
  >;
  setHiddenMessageIds: Dispatch<SetStateAction<Set<string>>>;
  messages: UIMessage[];
  status: "streaming" | "submitted" | "ready" | "error";
  regenerate: ({ messageId }: { messageId: string }) => void;
  chatId: string;
}

const Messages = ({
  updateChat,
  setMessageToEdit,
  setHandleRegenerate,
  setHiddenMessageIds,
  messages,
  status,
  regenerate,
  chatId,
}: Props) => {
  const lastMessage = messages.at(-1);
  const pathname = usePathname();

  const showLoader =
    (status === "submitted" &&
      messages.length > 0 &&
      messages[messages.length - 1].role === "user") ||
    (status === "streaming" &&
      lastMessage?.role === "assistant" &&
      lastMessage?.parts?.length === 0);

  return (
    <div className={cn("mx-auto flex w-full max-w-3xl flex-col gap-0 pt-10")}>
      {messages.map((message, index) => (
        <div key={`${message.id}-${index}`}>
          <MessageItem
            chatId={chatId}
            message={message}
            regenerate={regenerate}
            setHandleRegenerate={setHandleRegenerate}
            setHiddenMessageIds={setHiddenMessageIds}
            setMessageToEdit={setMessageToEdit}
            status={status}
            updateChat={updateChat}
          />
        </div>
      ))}

      {showLoader && pathname !== "/" && (
        <div className="flex w-full justify-start pt-4 pl-4">
          <Thinking size="sm" />
        </div>
      )}

      {status === "error" &&
        messages.length > 0 &&
        messages[messages.length - 1].role === "user" && (
          <div className="flex w-full justify-start pt-4 pl-4">
            <div className="whitespace-pre-wrap rounded-lg bg-destructive/80 px-4 py-2 text-background dark:text-foreground">
              There was an error generating the response.
            </div>
          </div>
        )}
    </div>
  );
};

export default Messages;
