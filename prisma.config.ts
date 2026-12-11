import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a direct connection. On Neon, DATABASE_URL is the pooled
// address (with "-pooler") for the website; the direct one is
// DATABASE_URL_UNPOOLED (what `neon env pull` writes) or DIRECT_URL.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "" },
});
