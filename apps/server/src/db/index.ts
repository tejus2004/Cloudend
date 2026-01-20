import { drizzle } from "drizzle-orm/node-postgres";

export const db = drizzle("postgresql://vishal@localhost:5432/cloudent-db");
