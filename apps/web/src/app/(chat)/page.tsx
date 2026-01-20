"use client";

import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import ChatView from "@/components/chat/ChatView";

export default function ChatPage() {
  const [chatId] = useState(() => uuidv4());

  return <ChatView autoResume={false} chatId={chatId} isNewChat={true} />;
}
