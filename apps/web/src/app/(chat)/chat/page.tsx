"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { authClient } from "@/lib/auth-client";

export default function ChatPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [chatId] = useState(() => uuidv4());

  useEffect(() => {
    if (session?.user) {
      // User is authenticated, redirect to the new chat page
      // The ChatView component will handle chat creation when the user submits their first message
      router.replace(`/chat/${chatId}?skipResume=1`);
    } else if (session === null) {
      // User not authenticated, redirect to login
      router.replace("/login");
    }
    // Only run when session changes from loading to loaded state
  }, [session?.user, chatId, router]);

  return null;
}
