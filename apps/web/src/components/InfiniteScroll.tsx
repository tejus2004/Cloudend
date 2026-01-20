"use client";

import { Loader } from "lucide-react";
import { useEffect } from "react";
import { useIntersectionObserver } from "@/hooks/use-intersection-observer";

interface Props {
  isManual?: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: (items: number) => void;
}

const InfiniteScroll = ({
  isManual = false,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: Props) => {
  const { targetRef, isIntersecting } = useIntersectionObserver({
    threshold: 0.5,
    rootMargin: "100px",
  });

  useEffect(() => {
    if (isIntersecting && hasNextPage && !isFetchingNextPage && !isManual) {
      fetchNextPage(10);
    }
  }, [
    isIntersecting,
    hasNextPage,
    isFetchingNextPage,
    isManual,
    fetchNextPage,
  ]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-1" ref={targetRef} />
      {hasNextPage && isFetchingNextPage && (
        <Loader className="size-4 animate-spin transition" />
      )}
    </div>
  );
};

export default InfiniteScroll;
