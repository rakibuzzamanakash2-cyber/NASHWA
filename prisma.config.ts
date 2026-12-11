import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a direct connection. On Neon, DATABASE_URL is the pooled
// address (with "-pooler") for the website and DIRECT_URL is the plain one.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
