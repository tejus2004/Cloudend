"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { motion } from "framer-motion";
import { WandSparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useScrollMessages } from "@/hooks/use-scroll-messages";
import { convertMessagesToAISDK } from "@/lib/utils";
import type { Message } from "@/types";
import { trpc } from "@/utils/trpc";
import Messages from "../messages/Messages";
import { useChatContext } from "../providers/ChatProvider";
import ChatInput from "./ChatInput";
import ChatSuggestions from "./ChatSuggestions";
import ScrollToBottom from "./ScrollToBottom";

interface Props {
  chatId: string;
  autoResume: boolean;
  isNewChat: boolean;
}

const ChatView = ({ chatId, isNewChat }: Props) => {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const createChat = useMutation(trpc.chats.createChat.mutationOptions());
  const updateChat = useMutation(trpc.chats.updateChatStatus.mutationOptions());
  const { data: messagesData } = useQuery(
    trpc.chats.getMessagesByChatId.queryOptions({ chatId })
  );

  const [hiddenMessageIds, setHiddenMessageIds] = useState<Set<string>>(
    new Set()
  );
  const [messageToEdit, setMessageToEdit] = useState<Message | null>(null);
  const [handleRegenerate, setHandleRegenerate] = useState<
    (() => Promise<void>) | undefined
  >(undefined);

  const {
    messages,
    status,
    regenerate,
    setMessages,
    setInitialMessages,
    sendMessage,
    setChatId,
  } = useChatContext();

  useEffect(() => {
    setChatId(chatId);
    if (messagesData) {
      const aiMessages = convertMessagesToAISDK(messagesData);
      setMessages(aiMessages);
      setInitialMessages(aiMessages);
    }
  }, [setChatId, chatId, setMessages, setInitialMessages, messagesData]);

  const {
    endRef,
    messagesContainerRef,
    showScrollButton,
    scrollToBottom,
    hasSentMessage,
  } = useScrollMessages({
    chatId,
    messages,
    status,
    isNewChat,
  });

  const handleInitialSubmit = () => {
    if (isCreatingChat) return; // Prevent multiple submissions

    setIsCreatingChat(true);
    createChat.mutate(
      {
        id: chatId,
        title: "New Chat",
      },
      {
        onSuccess: (data) => {
          setIsCreatingChat(false); // Reset state on success
          // Only redirect if the chat was actually created (not if it already existed)
          if (data.id === chatId) {
            router.replace(`/chat/${chatId}?skipResume=1`);
          }
        },
        onError: (error) => {
          console.error("Failed to create chat:", error);
          setIsCreatingChat(false); // Reset state on error
        },
      }
    );
  };

  const handleUpdateChat = async () => {
    await updateChat.mutateAsync({ chatId, status: "streaming" });
  };

  const visibleMessages = messages.filter((m) => !hiddenMessageIds.has(m.id));

  return (
    <div className="flex flex-1 flex-col">
      {isNewChat ? (
        <>
          <div className="hidden flex-1 flex-col items-center justify-center px-4 sm:flex">
            <div className="w-full max-w-3xl">
              <div className="mb-5 text-center">
                <h1 className="inline-flex items-center gap-2 font-semibold text-5xl">
                  <WandSparkles className="size-8" /> Get Started
                </h1>
              </div>

              <ChatInput
                chatId={chatId}
                handleInitialSubmit={handleInitialSubmit}
                handleRegenerate={handleRegenerate}
                input={input}
                isCreatingChat={isCreatingChat}
                isHomepageCentered={true}
                messageToEdit={messageToEdit}
                sendMessage={sendMessage}
                setInput={setInput}
                setMessageToEdit={setMessageToEdit}
                status={status}
                updateChat={handleUpdateChat}
              />
              <ChatSuggestions setSuggestions={setInput} />
            </div>
          </div>

          {/* for mobile */}
          <div className="flex flex-1 flex-col justify-center px-4 sm:hidden">
            <div className="w-full max-w-3xl">
              <div className="mb-5 text-left">
                <h1 className="inline-flex items-center gap-2 font-semibold text-3xl">
                  Get Started
                </h1>
              </div>
              <ChatSuggestions setSuggestions={setInput} />
            </div>
          </div>
          <ChatInput
            chatId={chatId}
            handleInitialSubmit={handleInitialSubmit}
            handleRegenerate={handleRegenerate}
            input={input}
            isCreatingChat={isCreatingChat}
            isHomepageCentered={false}
            messageToEdit={messageToEdit}
            sendMessage={sendMessage}
            setInput={setInput}
            setMessageToEdit={setMessageToEdit}
            status={status}
            updateChat={handleUpdateChat}
          />
        </>
      ) : (
        <>
          <div className="relative flex-1 overflow-hidden">
            <div
              className="hide-scrollbar absolute inset-0 overflow-y-auto px-2 pb-4 sm:px-4"
              ref={messagesContainerRef}
            >
              <Messages
                chatId={chatId}
                messages={visibleMessages}
                regenerate={regenerate}
                setHandleRegenerate={setHandleRegenerate}
                setHiddenMessageIds={setHiddenMessageIds}
                setMessageToEdit={setMessageToEdit}
                status={status}
                updateChat={handleUpdateChat}
              />
              <motion.div
                ref={endRef}
                style={{
                  height: hasSentMessage ? "20rem" : "0",
                  transition: "height",
                }}
              />
            </div>
            <ScrollToBottom
              onClick={() => scrollToBottom("auto")}
              show={showScrollButton}
            />
          </div>
          <ChatInput
            chatId={chatId}
            handleRegenerate={handleRegenerate}
            input={input}
            isHomepageCentered={true}
            messageToEdit={messageToEdit}
            sendMessage={sendMessage}
            setInput={setInput}
            setMessageToEdit={setMessageToEdit}
            status={status}
            updateChat={handleUpdateChat}
          />
        </>
      )}
    </div>
  );
};

export default ChatView;
