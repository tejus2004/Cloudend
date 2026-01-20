"use client";

import { IconDots, IconTrash } from "@tabler/icons-react";
import { Edit, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Chat } from "@/types";
import ChatRenameModal from "../modals/ChatRenameModal";
import DeleteChatModal from "../modals/DeleteChatModal";

export const ChatItemSkeleton = () => (
  <Skeleton className="h-6 w-full rounded-md" />
);

interface Props {
  chat: Chat;
}

const ChatItem = ({ chat }: Props) => {
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openRenameModal, setOpenRenameModal] = useState(false);
  const { isMobile } = useSidebar();

  const pathname = usePathname();

  return (
    <>
      <ChatRenameModal
        chat={chat}
        onCancel={() => setOpenRenameModal(false)}
        onOpenChange={setOpenRenameModal}
        open={openRenameModal}
      />
      <DeleteChatModal
        chatId={chat.id}
        onCancel={() => setOpenDeleteModal(false)}
        onOpenChange={setOpenDeleteModal}
        open={openDeleteModal}
      />

      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname === `/chat/${chat.id}`}>
          <div>
            <Link className="truncate font-medium" href={`/chat/${chat.id}`}>
              {chat.title}
            </Link>
          </div>
        </SidebarMenuButton>
        {chat.status === "streaming" ? (
          <SidebarMenuAction>
            <Loader2 className="size-4 animate-spin transition" />
          </SidebarMenuAction>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuAction
                className="rounded-sm data-[state=open]:bg-accent"
                showOnHover
              >
                <IconDots />
                <span className="sr-only">More</span>
              </SidebarMenuAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={isMobile ? "end" : "start"}
              className="w-24 rounded-lg"
              side={isMobile ? "bottom" : "right"}
            >
              <DropdownMenuItem onClick={() => setOpenRenameModal(true)}>
                <Edit />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setOpenDeleteModal(true)}
                variant="destructive"
              >
                <IconTrash />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </SidebarMenuItem>
    </>
  );
};

export default ChatItem;
