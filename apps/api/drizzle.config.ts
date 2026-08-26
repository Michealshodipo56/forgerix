import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  // Only manage the `public` schema. `neon_auth` (users_sync) is owned by Neon Auth.
  schemaFilter: ["public"],
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      "postgres://postgres:postgres@localhost:5432/promptforge",
  },
} satisfies Config;
