import { useQuery } from "@tanstack/react-query";
import { LIMITS } from "@/constants";
import { trpc } from "@/utils/trpc";

export const RESET_WINDOW = 1 * 12 * 60 * 60 * 1000;

export function useUsageStatus() {
  const { data: user, isLoading } = useQuery(
    trpc.user.getCurrentUser.queryOptions()
  );

  if (!user) {
    return {
      isLoading,
      canSend: false,
      messagesLeft: 0,
      nextReset: null,
      tier: "guest" as const,
      limit: LIMITS.guest,
    };
  }

  const tier = user.emailVerified ? ("verified" as const) : ("guest" as const);

  const limit = LIMITS[tier];
  const count = user.messageCount ?? 0;

  return {
    isLoading,
    canSend: count < limit,
    messagesLeft: Math.max(0, limit - count),
    nextReset: user.lastReset
      ? new Date(user.lastReset).getTime() + RESET_WINDOW
      : null,
    tier,
    limit,
  };
}
