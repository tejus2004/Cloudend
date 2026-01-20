import { google } from "@ai-sdk/google";
import {
  consumeStream,
  convertToModelMessages,
  generateText,
  type UIMessage,
} from "ai";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { v4 as uuidv4 } from "uuid";
import { db } from "../db";
import { chats, messages as messagesTable } from "../db/schema/chats";
import { createInfrastructureAgent } from "../lib/agent";
import { auth } from "../lib/auth";

const chatApp = new Hono();

// AI Chat endpoint with streaming support
chatApp.post("/", async (c) => {
  let currentChatId: string | undefined;

  try {
    // Authenticate user
    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const userId = session.user.id;
    const body = await c.req.json();

    const {
      message,
      id: chatId,
      trigger,
      messageId,
      timezone,
    }: {
      message?: UIMessage;
      id?: string;
      trigger?: string;
      messageId?: string;
      timezone?: string;
    } = body;

    // Get or create chat
    currentChatId = chatId || uuidv4();

    if (chatId) {
      // Verify chat exists and belongs to user
      const [existingChat] = await db
        .select()
        .from(chats)
        .where(eq(chats.id, chatId))
        .limit(1);

      if (!existingChat) {
        // Create new chat if doesn't exist
        await db.insert(chats).values({
          id: currentChatId,
          userId,
          title: "New Chat",
        });
      } else if (existingChat.userId !== userId) {
        return c.json({ error: "Forbidden" }, 403);
      }
    } else {
      // Create new chat
      await db.insert(chats).values({
        id: currentChatId,
        userId,
        title:
          message?.parts?.[0]?.type === "text"
            ? message.parts[0].text.substring(0, 50)
            : "New Chat",
      });
    }

    // Get chat messages
    const chatMessages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.chatId, currentChatId));

    let messages: UIMessage[] = chatMessages.map((msg) => ({
      id: msg.id,
      role: msg.role as "user" | "assistant",
      parts: msg.parts as UIMessage["parts"],
    }));

    // Handle regenerate
    if (trigger === "regenerate-message" && messageId) {
      const msgIndex = messages.findIndex((m) => m.id === messageId);
      if (msgIndex !== -1) {
        messages = messages.slice(0, msgIndex);
      }
    } else if (message) {
      // Add new message
      messages = [...messages, message];

      // Save user message to database
      await db.insert(messagesTable).values({
        id: message.id,
        chatId: currentChatId,
        userId,
        role: message.role,
        parts: message.parts,
      });
    }

    // Get model configuration (default to gpt-4o)
    const modelName = body.model || "gpt-4o";

    // Create infrastructure agent
    const agent = createInfrastructureAgent(userId, currentChatId, {
      modelName,
      timezone: timezone || "UTC",
      maxSteps: 10,
    });

    // Stream AI response using agent
    const result = agent.stream({
      messages: convertToModelMessages(messages),
    });

    // Return streaming response with proper stream handling
    try {
      return result.toUIMessageStreamResponse({
        headers: {
          "X-Chat-Id": currentChatId,
          "Transfer-Encoding": "chunked",
          Connection: "keep-alive",
        },
        onFinish: async ({ responseMessage }) => {
          try {
            // Extract text from the response message
            const textParts = responseMessage.parts.filter(
              (part) => part.type === "text"
            );
            const responseText = textParts
              .map((part) => ("text" in part ? part.text : ""))
              .join("");

            if (responseText && currentChatId) {
              // Generate a UUID for the assistant message if it's missing
              const messageId = responseMessage.id || uuidv4();

              await db.insert(messagesTable).values({
                id: messageId,
                chatId: currentChatId,
                userId,
                role: "assistant",
                parts: responseMessage.parts,
              });

              console.log(`Saved assistant message ${messageId} to database`);
            }

            // Update chat status back to ready when stream finishes
            if (currentChatId) {
              await db
                .update(chats)
                .set({
                  status: "ready",
                  updatedAt: new Date(),
                })
                .where(eq(chats.id, currentChatId));
            }

            console.log(`Updated chat ${currentChatId} status to ready`);
          } catch (error: unknown) {
            console.error(
              "Error saving assistant message or updating chat status:",
              error instanceof Error ? error.message : String(error)
            );
          }
        },
        consumeSseStream: consumeStream,
      });
    } catch (streamError) {
      console.error("Streaming error:", streamError);

      // Update chat status to error when streaming fails
      try {
        await db
          .update(chats)
          .set({
            status: "error",
            updatedAt: new Date(),
          })
          .where(eq(chats.id, currentChatId));

        console.log(
          `Updated chat ${currentChatId} status to error due to streaming failure`
        );
      } catch (updateError) {
        console.error(
          "Error updating chat status after streaming failure:",
          updateError
        );
      }

      return c.json(
        {
          error: "Streaming failed",
          message: (streamError as Error).message,
        },
        500
      );
    }
  } catch (error) {
    console.error("Chat error:", error);

    // Update chat status to error for general chat processing failures
    try {
      if (currentChatId) {
        await db
          .update(chats)
          .set({
            status: "error",
            updatedAt: new Date(),
          })
          .where(eq(chats.id, currentChatId));

        console.log(
          `Updated chat ${currentChatId} status to error due to general failure`
        );
      }
    } catch (updateError) {
      console.error(
        "Error updating chat status after general failure:",
        updateError
      );
    }

    return c.json(
      {
        error: "Internal server error",
        message: (error as Error).message,
      },
      500
    );
  }
});

// Get chat endpoint for resuming streams
chatApp.get("/:id/stream", async (c) => {
  try {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const chatId = c.req.param("id");

    // Check if chat has active stream
    // For now, return 204 (no active stream)
    // In future, implement stream resumption with resumable-stream
    return c.body(null, 204);
  } catch (error) {
    console.error("Stream resume error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// Generate chat title from user message
chatApp.post("/generate-title", async (c) => {
  try {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { message } = await c.req.json<{ message: string }>();

    if (
      !message ||
      typeof message !== "string" ||
      message.trim().length === 0
    ) {
      return c.json({ error: "Message is required" }, 400);
    }

    const { text: title } = await generateText({
      model: google("gemini-2.0-flash-exp"),
      prompt: message,
      system: `
You are a helpful assistant that summarizes the user's first message into a short, clear title.

Guidelines:
- The title should summarize the message's intent or topic.
- Limit to 4 words or fewer.
- Keep it under 50 characters.
- Do not use quotation marks, colons, or the word "title".
- Return only the title text, nothing else.
      `,
    });

    return c.json({ title: title.trim() });
  } catch (error) {
    console.error("Title generation error:", error);
    return c.json(
      {
        error: "Failed to generate title",
        message: (error as Error).message,
      },
      500
    );
  }
});

export { chatApp };
