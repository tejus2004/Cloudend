import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteScroll from "@/components/InfiniteScroll";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
} from "@/components/ui/sidebar";
import { trpc } from "@/utils/trpc";
import ChatItem, { ChatItemSkeleton } from "./ChatItem";

const ChatListSkeleton = () => (
  <div className="flex flex-col gap-3 px-2">
    {Array.from({ length: 25 }).map((_, index) => (
      <ChatItemSkeleton key={index} />
    ))}
  </div>
);

const ChatList = () => {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useInfiniteQuery({
      ...trpc.chats.getMany.infiniteQueryOptions({
        limit: 10,
        isArchived: false,
      }),
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      initialPageParam: 0,
    });

  const allChats = data?.pages.flatMap((page) => page.items) ?? [];

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const grouped = {
    today: allChats.filter((chat) => new Date(chat.updatedAt) >= startOfToday),
    last7Days: allChats.filter((chat) => {
      const updatedAt = new Date(chat.updatedAt);
      return updatedAt < startOfToday && updatedAt >= sevenDaysAgo;
    }),
    older: allChats.filter((chat) => new Date(chat.updatedAt) < sevenDaysAgo),
  };

  return (
    <div className="overflow-y-auto pb-20">
      {isLoading && <ChatListSkeleton />}

      {/* Today */}
      {grouped.today.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel>Today</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {grouped.today.map((chat) => (
                <ChatItem chat={chat} key={chat.id} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      {/* Last 7 Days */}
      {grouped.last7Days.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel>Last 7 Days</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {grouped.last7Days.map((chat) => (
                <ChatItem chat={chat} key={chat.id} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      {/* Older */}
      {grouped.older.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel>Older</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {grouped.older.map((chat) => (
                <ChatItem chat={chat} key={chat.id} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      {(grouped.last7Days.length > 0 ||
        grouped.older.length > 0 ||
        grouped.today.length > 0) && (
        <InfiniteScroll
          fetchNextPage={(items) => fetchNextPage()}
          hasNextPage={hasNextPage ?? false}
          isFetchingNextPage={isFetchingNextPage}
        />
      )}
    </div>
  );
};

export default ChatList;
