"use client";

import { History, LayoutDashboard, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import SearchCommand from "../modals/SearchCommand";

const SidebarUtils = () => {
  const [openSearch, setOpenSearch] = useState(false);

  return (
    <>
      <SearchCommand onOpenChange={setOpenSearch} open={openSearch} />

      <SidebarGroup>
        <SidebarGroupContent className="flex flex-col gap-2">
          <Button
            asChild
            className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
          >
            <Link href="/chat">
              <span>New Chat</span>
            </Link>
          </Button>
          <SidebarMenu>
            <SidebarMenuItem>
              <Link href="/dashboard">
                <SidebarMenuButton className="flex gap-2">
                  <LayoutDashboard />
                  <span className="font-medium">Dashboard</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                className="gap-2"
                onClick={() => setOpenSearch(true)}
              >
                <Search />
                <span className="font-medium">Search Chats</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/history">
                <SidebarMenuButton className="flex gap-2">
                  <History />
                  <span className="font-medium">History</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  );
};

export default SidebarUtils;
