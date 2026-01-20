"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import InfiniteScroll from "@/components/InfiniteScroll";
import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { trpc } from "@/utils/trpc";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SearchChatListSkeleton = () => (
  <div className="flex flex-col gap-2 px-2 pb-4">
    {Array.from({ length: 5 }).map((_, index) => (
      <Skeleton className="h-4 rounded-lg" key={index} />
    ))}
  </div>
);

const SearchCommand = ({ open, onOpenChange }: Props) => {
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 200);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: queryError,
  } = useInfiniteQuery({
    ...trpc.chats.search.infiniteQueryOptions({
      query: debouncedQuery,
      limit: 10,
    }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: 0,
  });

  const results = data?.pages.flatMap((page) => page.items) ?? [];

  // Handle authentication errors
  useEffect(() => {
    if (queryError?.message === "Unauthorized") {
      setError("Authentication required. Please refresh the page.");
    } else if (queryError) {
      setError("Failed to load chats. Please try again.");
    } else {
      setError(null);
    }
  }, [queryError]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onOpenChange]);

  return (
    <CommandDialog onOpenChange={onOpenChange} open={open}>
      <CommandInput
        onValueChange={setQuery}
        placeholder="Search your chats..."
        value={query}
      />
      <CommandList className="px-2 py-4">
        {error ? (
          <div className="px-2 py-4 text-center text-muted-foreground text-sm">
            {error}
          </div>
        ) : (
          <>
            <CommandEmpty>No chats found.</CommandEmpty>

            {isLoading && <SearchChatListSkeleton />}

            {!isLoading &&
              results.map((chat) => (
                <CommandItem
                  asChild
                  className="mt-2 h-8 cursor-pointer rounded-lg first:mt-0"
                  key={chat.id}
                  title={chat.title}
                  value={chat.title}
                >
                  <Link
                    href={`/chat/${chat.id}`}
                    onClick={() => onOpenChange(false)}
                  >
                    {chat.title}
                  </Link>
                </CommandItem>
              ))}
            <InfiniteScroll
              fetchNextPage={fetchNextPage as (items: number) => void}
              hasNextPage={hasNextPage ?? false}
              isFetchingNextPage={isFetchingNextPage}
            />
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};

export default SearchCommand;
