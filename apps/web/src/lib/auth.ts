import { type BetterAuthOptions, betterAuth } from "better-auth";
import { createAuthClient } from "better-auth/client";

// Server-side auth instance (for API routes and server components)
export const auth = betterAuth({
  baseURL: "http://localhost:3000",
  trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001"],
} as BetterAuthOptions);

// Client-side auth client (for React components)
// This is re-exported from auth-client.ts for consistency
export { authClient } from "./auth-client";

// Helper function to get session on server-side
export async function getSession(headers: Headers) {
  return auth.api.getSession({ headers });
}
