import type { UIMessage } from "ai";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Message } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function injectCurrentDate(prompt: string, timezone = "Asia/Kolkata") {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    dateStyle: "full",
    timeStyle: "long",
  });
  const currentDate = formatter.format(now);
  return prompt.replace("{{CURRENT_DATE}}", currentDate);
}

export function sanitizeText(text: string) {
  return text.replace(/[<>]/g, "");
}

export function convertMessagesToAISDK(messages: Message[]): UIMessage[] {
  return messages.map((msg) => ({
    id: msg.id,
    role: msg.role.toLowerCase() === "user" ? "user" : "assistant",
    parts: msg.parts as UIMessage["parts"],
    createdAt: msg.createdAt,
  })) as UIMessage[];
}

export const getLimit = (isVerified = false) => (isVerified ? 100 : 20);
