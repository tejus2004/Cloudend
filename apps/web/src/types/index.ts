import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/src/routers";

type RouterOutput = inferRouterOutputs<AppRouter>;

export type Chat = RouterOutput["chats"]["getMany"]["items"][number];
export type Message = RouterOutput["chats"]["getMessagesByChatId"][number];
