import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { streams } from "../db/schema/chats";
import { protectedProcedure, router } from "../lib/trpc";

export const streamsRouter = router({
  // Load streams for a chat
  loadStreams: protectedProcedure
    .input(z.object({ chatId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const chatStreams = await db
        .select()
        .from(streams)
        .where(eq(streams.chatId, input.chatId));

      return chatStreams.map((stream) => stream.id);
    }),

  // Append stream ID
  appendStreamId: protectedProcedure
    .input(
      z.object({
        chatId: z.string().uuid(),
        streamId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await db.insert(streams).values({
        id: input.streamId,
        chatId: input.chatId,
      });

      return { success: true };
    }),
});
