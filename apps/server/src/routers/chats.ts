import { TRPCError } from "@trpc/server";
import { and, desc, eq, like } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { chats, messages, streams } from "../db/schema/chats";
import { protectedProcedure, router } from "../lib/trpc";

export const chatsRouter = router({
  // Get chat by UUID
  getChatByUUID: protectedProcedure
    .input(z.object({ chatId: z.uuid() }))
    .query(async ({ ctx, input }) => {
      const [chat] = await db
        .select()
        .from(chats)
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        )
        .limit(1);

      return chat || null;
    }),

  rename: protectedProcedure
    .input(z.object({ chatId: z.string().uuid(), title: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(chats)
        .set({ title: input.title })
        .where(eq(chats.id, input.chatId));
    }),

  // Get messages by chat ID
  getMessagesByChatId: protectedProcedure
    .input(z.object({ chatId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Verify chat belongs to user
      const [chat] = await db
        .select()
        .from(chats)
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        )
        .limit(1);

      if (!chat) {
        return [];
      }

      const chatMessages = await db
        .select()
        .from(messages)
        .where(eq(messages.chatId, input.chatId))
        .orderBy(messages.createdAt);

      return chatMessages;
    }),

  // Create message
  createMessage: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        role: z.string(),
        parts: z.any(),
        chatId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [message] = await db
        .insert(messages)
        .values({
          ...input,
          userId: ctx.session.user.id,
        })
        .returning();

      return { id: message.id };
    }),

  // Update message
  updateMessage: protectedProcedure
    .input(
      z.object({
        messageId: z.string().uuid(),
        parts: z.any(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await db
        .update(messages)
        .set({
          parts: input.parts,
          role: "user",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(messages.id, input.messageId),
            eq(messages.userId, ctx.session.user.id)
          )
        );

      return { success: true };
    }),

  // Delete message
  deleteMessage: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const result = await db
        .delete(messages)
        .where(
          and(
            eq(messages.id, input.id),
            eq(messages.userId, ctx.session.user.id)
          )
        );

      return { success: true };
    }),

  // Create chat
  createChat: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if chat already exists
        const [existing] = await db
          .select()
          .from(chats)
          .where(eq(chats.id, input.id))
          .limit(1);

        if (existing) {
          return { id: existing.id };
        }

        const [chat] = await db
          .insert(chats)
          .values({
            id: input.id,
            title: input.title,
            status: "ready",
            archived: false,
            userId: ctx.session.user.id,
          })
          .returning();

        return { id: chat.id };
      } catch (error) {
        // Handle duplicate key error gracefully
        if (error instanceof Error && error.message.includes("duplicate key")) {
          // Chat already exists, return it
          const [existing] = await db
            .select()
            .from(chats)
            .where(eq(chats.id, input.id))
            .limit(1);

          if (existing) {
            console.log(
              `Chat ${input.id} already exists, returning existing chat`
            );
            return { id: existing.id };
          }
        }

        // Re-throw other errors
        console.error("Error creating chat:", error);
        throw error;
      }
    }),

  // Update chat title
  updateChatTitle: protectedProcedure
    .input(
      z.object({
        chatId: z.string().uuid(),
        title: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await db
        .update(chats)
        .set({
          title: input.title,
          updatedAt: new Date(),
        })
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        );

      return { success: true };
    }),

  // Update chat status
  updateChatStatus: protectedProcedure
    .input(
      z.object({
        chatId: z.string().uuid(),
        status: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await db
        .update(chats)
        .set({
          status: input.status,
          updatedAt: new Date(),
        })
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        );

      return { success: true };
    }),

  // Delete chat
  deleteOne: protectedProcedure
    .input(z.object({ chatId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [chat] = await db
        .select()
        .from(chats)
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        )
        .limit(1);

      if (!chat) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Chat not found",
        });
      }

      // Delete associated messages, streams (cascade should handle this)
      await db.delete(chats).where(eq(chats.id, input.chatId));

      return { success: true, id: chat.id };
    }),

  // Search chats
  search: protectedProcedure
    .input(
      z.object({
        query: z.string().optional(),
        limit: z.number().optional().default(20),
        cursor: z.number().optional().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const limit = input.limit;
      const offset = input.cursor;

      let query = db
        .select()
        .from(chats)
        .where(
          and(eq(chats.userId, ctx.session.user.id), eq(chats.archived, false))
        )
        .orderBy(desc(chats.updatedAt))
        .limit(limit + 1)
        .offset(offset);

      if (input.query) {
        query = db
          .select()
          .from(chats)
          .where(
            and(
              eq(chats.userId, ctx.session.user.id),
              eq(chats.archived, false),
              like(chats.title, `%${input.query}%`)
            )
          )
          .orderBy(desc(chats.updatedAt))
          .limit(limit + 1)
          .offset(offset);
      }

      const results = await query;
      const hasMore = results.length > limit;
      const items = hasMore ? results.slice(0, -1) : results;

      return {
        items,
        nextCursor: hasMore ? offset + limit : undefined,
      };
    }),

  // Get many chats (with pagination)
  getMany: protectedProcedure
    .input(
      z.object({
        isArchived: z.boolean().optional().default(false),
        limit: z.number().optional().default(20),
        cursor: z.number().optional().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const limit = input.limit;
      const offset = input.cursor;

      const results = await db
        .select()
        .from(chats)
        .where(
          and(
            eq(chats.userId, ctx.session.user.id),
            eq(chats.archived, input.isArchived)
          )
        )
        .orderBy(desc(chats.updatedAt))
        .limit(limit + 1)
        .offset(offset);

      const hasMore = results.length > limit;
      const items = hasMore ? results.slice(0, -1) : results;

      return {
        items,
        nextCursor: hasMore ? offset + limit : undefined,
      };
    }),

  // Get one chat
  getOne: protectedProcedure
    .input(z.object({ chatId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [chat] = await db
        .select()
        .from(chats)
        .where(
          and(eq(chats.id, input.chatId), eq(chats.userId, ctx.session.user.id))
        )
        .limit(1);

      if (!chat) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Chat not found",
        });
      }

      return chat;
    }),
});
