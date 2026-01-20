"use client";

import { IconDotsVertical, IconLogout } from "@tabler/icons-react";
import { createAuthClient } from "better-auth/react";
import { CommandIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import SearchCommand from "../modals/SearchCommand";

interface Props {
  name: string;
  email: string;
  image: string;
  messageCount: number;
  lastReset: number | null;
}

//can be harcoded since this renders for verified users only
const LIMIT = 20;

const UserInfo = ({ name, email, image, messageCount, lastReset }: Props) => {
  const [openSearch, setOpenSearch] = useState(false);

  const { isMobile } = useSidebar();

  const authClient = createAuthClient();

  const signOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.replace("/");
        },
        onError: (error) => {
          console.log("Couldn't sign out", error);
        },
      },
    });
  };

  const messagesLeft = Math.max(LIMIT - messageCount, 0);
  const percent = Math.min((messageCount / LIMIT) * 100, 100);

  const nextResetHours =
    lastReset != null
      ? Math.max(
          0,

          (lastReset + 1 * 12 * 60 * 60 * 1000 - Date.now()) / (1000 * 60 * 60)
        )
      : null;

  return (
    <>
      <SearchCommand onOpenChange={setOpenSearch} open={openSearch} />
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                size="lg"
              >
                <Avatar className="h-8 w-8 rounded-full">
                  <AvatarImage alt={name} src={image} />
                  <AvatarFallback className="rounded-full">
                    <Image
                      alt="fallback"
                      className="rounded-full"
                      height={32}
                      src="https://avatar.vercel.sh/jack"
                      width={32}
                    />
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{name}</span>
                  <span className="truncate text-muted-foreground text-xs">
                    {email}
                  </span>
                </div>
                <IconDotsVertical className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-full">
                    <AvatarImage alt={name} src={image} />
                    <AvatarFallback className="rounded-full">
                      <Image
                        alt="fallback"
                        className="rounded-full"
                        height={32}
                        src="https://avatar.vercel.sh/jack"
                        width={32}
                      />
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-muted-foreground text-xs">
                      {email}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <div className="space-y-2 px-2 py-1.5">
                  <Progress className="h-2" value={percent} />
                  <p className="text-muted-foreground text-xs">
                    {messagesLeft} / {LIMIT} messages left
                  </p>
                  {nextResetHours !== null && (
                    <p className="text-muted-foreground text-xs">
                      {nextResetHours < 1
                        ? "Resets in less than 1 hr"
                        : `Resets in ${
                            Number.isInteger(nextResetHours)
                              ? nextResetHours
                              : Number(nextResetHours.toFixed(1))
                          } ${nextResetHours > 1 ? "hrs" : "hr"}`}
                    </p>
                  )}
                </div>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setOpenSearch(true)}>
                  <div className="flex items-center gap-0.5">
                    <CommandIcon />{" "}
                    <span className="font-medium text-sm">+ k</span>
                  </div>
                  Search
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}>
                <IconLogout />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  );
};

export default UserInfo;
