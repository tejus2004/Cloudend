"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";

import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";
import { ModeToggle } from "../theme/ModeToggle";

const ChatHeader = () => {
  const { chatId } = useParams();
  const chatIdString = typeof chatId === "string" ? chatId : undefined;

  const { data: chat } = useQuery(
    trpc.chats.getChatByUUID.queryOptions({ chatId: chatIdString as string })
  );

  const handleSignOut = async () => {
    await authClient.signOut();
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-20 flex h-[--header-height] shrink-0 items-center gap-2 rounded-t-xl border-b backdrop-blur-lg transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-[--header-height]">
      <div className="flex w-full items-center gap-1 px-4 py-2 lg:gap-2 lg:px-6">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          {chat ? (
            <motion.p
              animate={{
                opacity: 1,
                transition: {
                  duration: 0.4,
                },
              }}
              className="font-medium"
              initial={{
                opacity: 0,
              }}
            >
              {chat.title ?? ""}
            </motion.p>
          ) : (
            <></>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <ModeToggle />
          <Button onClick={handleSignOut} size="sm" variant="outline">
            Sign Out
          </Button>
        </div>
      </div>
    </header>
  );
};

export default ChatHeader;
