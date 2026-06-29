import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  pgEnum,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

export const authProviderEnum = pgEnum("auth_provider", [
  "email",
  "github",
  "google",
]);
export const roleEnum = pgEnum("role", ["user", "admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }),
  name: varchar("name", { length: 128 }).notNull(),
  avatarUrl: text("avatar_url"),
  authProvider: authProviderEnum("auth_provider").default("email").notNull(),
  authProviderId: varchar("auth_provider_id", { length: 255 }),
  role: roleEnum("role").default("user"),
  emailVerified: boolean("email_verified").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const scaleTargetEnum = pgEnum("scale_target", [
  "small",
  "medium",
  "large",
  "enterprise",
]);
export const projectStatusEnum = pgEnum("project_status", [
  "draft",
  "generating",
  "completed",
  "failed",
]);

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 128 }).notNull(),
  ownerId: uuid("owner_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  teamId: uuid("team_id").references(() => teams.id),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description").notNull(),
  techPreferences: jsonb("tech_preferences").default({}),
  scaleTarget: scaleTargetEnum("scale_target").default("medium"),
  status: projectStatusEnum("status").default("draft"),
  generationCount: integer("generation_count").default(0),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
