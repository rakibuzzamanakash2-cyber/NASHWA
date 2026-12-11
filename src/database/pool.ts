import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

const globalForPg = global as unknown as { pool: Pool };

export const pool =
  globalForPg.pool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    // Hosted databases need SSL, a database on this computer doesn't
    ssl: /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || "")
      ? false
      : { rejectUnauthorized: false },

    // On Vercel every running function has its own pool, so keep each small;
    // Neon's pooled address (DATABASE_URL with "-pooler") shares them out.
    max: process.env.VERCEL ? 3 : 20,
    idleTimeoutMillis: 30000,
    // Hosted databases can need a few seconds to wake up
    connectionTimeoutMillis: 15000,
  });

// Hosted databases close idle connections. Without this, that stops the server.
if (pool.listenerCount("error") === 0) {
  pool.on("error", (error) => console.error("Database connection closed:", error.message));
}

if (process.env.NODE_ENV !== "production") {
  globalForPg.pool = pool;
}

async function verify() {
  try {
    await pool.query("SELECT NOW()");
    console.log("DB connected successfully");
  } catch {
    console.error("Error connecting to DB");
  }
}

if (process.env.NODE_ENV === "development") {
  verify();
}

export default pool;
