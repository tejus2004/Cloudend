"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { WandSparkles } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { queryClient, trpc } from "@/utils/trpc";
import ChatList from "./ChatList";
import LoginButton from "./LoginButton";
import SidebarUtils from "./SidebarUtils";
import UserInfo from "./UserInfo";

const ChatSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
  const { data: session } = authClient.useSession();
  const { data: userData } = useQuery(trpc.user.getCurrentUser.queryOptions());

  const resetQuota = useMutation(
    trpc.user.resetUserQuota.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["user"] });
      },
    })
  );

  const hasResetRef = React.useRef(false);

  React.useEffect(() => {
    if (userData && !hasResetRef.current) {
      resetQuota.mutate();
      hasResetRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData]);

  const isLoading = !userData;

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="py-3.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link className="flex items-center gap-2 p-1.5" href="/">
              <span className="font-semibold text-base">Cloudent</span>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="overflow-x-hidden">
        <SidebarUtils />

        <SidebarSeparator />
        <ChatList />
      </SidebarContent>
      <SidebarFooter>
        {isLoading ? (
          <Skeleton className="h-5 rounded-md" />
        ) : session?.user ? (
          <UserInfo
            email={
              userData?.email ?? session?.user.email ?? "johndoe@example.com"
            }
            image={
              userData?.image ??
              session?.user.image ??
              "https://avatar.vercel.sh/jack"
            }
            lastReset={
              userData?.lastReset
                ? new Date(userData.lastReset).getTime()
                : null
            }
            messageCount={userData?.messageCount ?? 0}
            name={userData?.name ?? session?.user.name ?? "John Doe"}
          />
        ) : (
          <LoginButton />
        )}
      </SidebarFooter>
    </Sidebar>
  );
};

export default ChatSidebar;
