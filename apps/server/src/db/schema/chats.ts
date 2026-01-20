import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const chats = pgTable(
  "chats",
  {
    id: text("id").primaryKey(), // UUID
    title: text("title").notNull(),
    archived: boolean("archived").notNull().default(false),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status").default("ready"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("chats_user_idx").on(table.userId),
    index("chats_user_archived_idx").on(table.userId, table.archived),
    index("chats_user_updated_idx").on(table.userId, table.updatedAt),
  ]
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(), // UUID
    role: text("role").notNull(),
    parts: jsonb("parts").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("messages_chat_idx").on(table.chatId),
    index("messages_user_idx").on(table.userId),
    index("messages_chat_created_idx").on(table.chatId, table.createdAt),
  ]
);

export const streams = pgTable(
  "streams",
  {
    id: text("id").primaryKey(), // UUID
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("streams_chat_idx").on(table.chatId)]
);

export const awsCredentials = pgTable(
  "aws_credentials",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessKeyId: text("access_key_id").notNull(), // encrypted
    secretAccessKey: text("secret_access_key").notNull(), // encrypted
    region: text("region").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("aws_credentials_user_idx").on(table.userId)]
);

export const infrastructureRequests = pgTable(
  "infrastructure_requests",
  {
    id: text("id").primaryKey(), // UUID
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    userQuery: text("user_query").notNull(),
    generatedCode: text("generated_code"),
    status: text("status").notNull(), // generating, preview, awaiting_approval, applying, deployed, failed
    previewOutput: text("preview_output"),
    estimatedCost: real("estimated_cost"),
    appliedResources: jsonb("applied_resources").$type<string[]>(),
    errorMessage: text("error_message"),
    resourceType: text("resource_type"), // s3, ec2, rds, vpc, lambda, dynamodb
    resourceName: text("resource_name"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("infrastructure_requests_user_idx").on(table.userId),
    index("infrastructure_requests_chat_idx").on(table.chatId),
    index("infrastructure_requests_user_status_idx").on(
      table.userId,
      table.status
    ),
  ]
);
