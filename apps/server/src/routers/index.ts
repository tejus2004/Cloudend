import { protectedProcedure, publicProcedure, router } from "../lib/trpc";
import { awsRouter } from "./aws";
import { chatsRouter } from "./chats";
import { infrastructureRouter } from "./infrastructure";
import { streamsRouter } from "./streams";
import { userRouter } from "./user";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => "OK"),
  privateData: protectedProcedure.query(({ ctx }) => ({
    message: "This is private",
    user: ctx.session.user,
  })),
  chats: chatsRouter,
  aws: awsRouter,
  infrastructure: infrastructureRouter,
  streams: streamsRouter,
  user: userRouter,
});
export type AppRouter = typeof appRouter;
