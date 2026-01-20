"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import ChatView from "@/components/chat/ChatView";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

export default function MessagesPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const chatId = params.chatId as string;

  // Get chat by UUID using tRPC
  const {
    data: chat,
    isLoading: chatLoading,
    error: chatError,
  } = useQuery(trpc.chats.getChatByUUID.queryOptions({ chatId }));

  // Get current user using Better Auth
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  const skipResume = searchParams.get("skipResume") === "1";

  useEffect(() => {
    // Simple UUID validation regex
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    // Validate UUID format
    if (!uuidRegex.test(chatId)) {
      router.replace("/");
      return;
    }

    // Don't redirect while loading
    if (chatLoading || sessionLoading) return;

    // Check if user owns the chat
    if (chat && session && chat.userId !== session.user.id) {
      router.replace("/");
      return;
    }

    // Redirect if chat not found
    if (chat === null) {
      router.replace("/");
      return;
    }
  }, [chatId, chat?.userId, session?.user?.id]);

  // Show loading while checking authentication and chat data
  if (sessionLoading || chatLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin" />
          <p className="text-muted-foreground">Loading chat...</p>
        </div>
      </div>
    );
  }

  // Show error state if chat failed to load
  if (chatError) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Failed to load chat</p>
          <button
            className="mt-2 text-blue-500 text-sm hover:underline"
            onClick={() => router.replace("/")}
          >
            Go back to home
          </button>
        </div>
      </div>
    );
  }

  return (
    <ChatView autoResume={!skipResume} chatId={chatId} isNewChat={false} />
  );
}
