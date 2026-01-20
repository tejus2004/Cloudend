import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "../db";
import { awsCredentials } from "../db/schema/chats";
import { decrypt, encrypt } from "../lib/crypto";
import { protectedProcedure, router } from "../lib/trpc";

export const awsRouter = router({
  // Get user's AWS credentials (sanitized)
  getCredentials: protectedProcedure.query(async ({ ctx }) => {
    const [credentials] = await db
      .select({
        region: awsCredentials.region,
        createdAt: awsCredentials.createdAt,
      })
      .from(awsCredentials)
      .where(
        and(
          eq(awsCredentials.userId, ctx.session.user.id),
          eq(awsCredentials.isActive, true)
        )
      )
      .limit(1);

    if (!credentials) {
      return null;
    }

    return {
      ...credentials,
      hasCredentials: true,
    };
  }),

  // Save AWS credentials (encrypts on server before storage)
  saveCredentials: protectedProcedure
    .input(
      z.object({
        accessKeyId: z.string().min(16).max(128),
        secretAccessKey: z.string().min(16).max(128),
        region: z.string().min(2).max(50),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Deactivate existing credentials
      await db
        .update(awsCredentials)
        .set({ isActive: false })
        .where(eq(awsCredentials.userId, ctx.session.user.id));

      // Encrypt credentials on server before storage
      const encryptedAccessKeyId = encrypt(input.accessKeyId);
      const encryptedSecretAccessKey = encrypt(input.secretAccessKey);

      // Save encrypted credentials
      const [credential] = await db
        .insert(awsCredentials)
        .values({
          id: nanoid(),
          userId: ctx.session.user.id,
          accessKeyId: encryptedAccessKeyId,
          secretAccessKey: encryptedSecretAccessKey,
          region: input.region,
          isActive: true,
        })
        .returning();

      return {
        success: true,
        id: credential.id,
      };
    }),

  // Get credentials for execution (decrypts on server)
  getCredentialsForExecution: protectedProcedure.query(async ({ ctx }) => {
    const [credentials] = await db
      .select()
      .from(awsCredentials)
      .where(
        and(
          eq(awsCredentials.userId, ctx.session.user.id),
          eq(awsCredentials.isActive, true)
        )
      )
      .limit(1);

    if (!credentials) {
      return null;
    }

    try {
      // Decrypt credentials for execution
      const decryptedAccessKeyId = decrypt(credentials.accessKeyId);
      const decryptedSecretAccessKey = decrypt(credentials.secretAccessKey);

      return {
        accessKeyId: decryptedAccessKeyId,
        secretAccessKey: decryptedSecretAccessKey,
        region: credentials.region,
      };
    } catch (error) {
      console.error("Failed to decrypt AWS credentials:", error);
      throw new Error(
        "Failed to decrypt AWS credentials. Please re-enter your credentials."
      );
    }
  }),

  // Delete AWS credentials
  deleteCredentials: protectedProcedure.mutation(async ({ ctx }) => {
    await db
      .delete(awsCredentials)
      .where(eq(awsCredentials.userId, ctx.session.user.id));

    return { success: true };
  }),
});
