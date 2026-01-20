/**
 * Error handling utilities for the server
 */

import { TRPCError } from "@trpc/server";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/**
 * Standard error codes used throughout the application
 */
export const ErrorCodes = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
  CONFLICT: "CONFLICT",
  VALIDATION_ERROR: "VALIDATION_ERROR",
} as const;

/**
 * Create a standardized tRPC error
 */
export function createTRPCError(
  code: keyof typeof ErrorCodes,
  message: string,
  cause?: unknown
): TRPCError {
  const trpcCode = code as
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "BAD_REQUEST"
    | "INTERNAL_SERVER_ERROR"
    | "CONFLICT";

  return new TRPCError({
    code: trpcCode,
    message,
    cause,
  });
}

/**
 * Create a standardized Hono error response
 */
export function createHonoError(
  c: Context,
  statusCode: number,
  message: string,
  details?: unknown
) {
  return c.json(
    {
      error: message,
      details: details as Record<string, unknown>,
    },
    statusCode as ContentfulStatusCode
  );
}

/**
 * Handle async errors in Hono routes
 */
export function handleAsyncError(error: unknown, c: Context) {
  console.error("Async error:", error);

  if (error instanceof Error) {
    return createHonoError(c, 500, error.message);
  }

  return createHonoError(c, 500, "Internal server error");
}

/**
 * Validate required environment variables
 */
export function validateEnv(vars: string[]): void {
  const missing = vars.filter((v) => !process.env[v]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
}
