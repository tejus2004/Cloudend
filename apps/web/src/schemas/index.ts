import { z } from "zod";

export const chatInputSchema = z.object({
  prompt: z.string().optional(),
  file: z
    .object({
      name: z.string(),
      url: z.string().optional(),
      key: z.string().optional(),
      type: z.string().optional(),
    })
    .optional(),
});

export const chatRenameSchema = z.object({
  title: z.string().min(1, "Title is required").max(50, "Title is too long"),
});
