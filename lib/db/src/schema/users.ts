import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  supabaseUserId: text("supabase_user_id").notNull().unique(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const iptvCredentialsTable = pgTable("iptv_credentials", {
  id: serial("id").primaryKey(),
  userId: serial("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  iptvType: text("iptv_type").notNull().default("xtream"), // "xtream" | "m3u"
  serverUrl: text("server_url"),
  username: text("username"),
  password: text("password"),
  m3uUrl: text("m3u_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export const insertIptvCredentialsSchema = createInsertSchema(iptvCredentialsTable).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
export type IptvCredentials = typeof iptvCredentialsTable.$inferSelect;
export type InsertIptvCredentials = z.infer<typeof insertIptvCredentialsSchema>;
