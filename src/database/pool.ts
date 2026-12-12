import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import dotenv from "dotenv";
dotenv.config();

const globalForPg = global as unknown as { pool: Pool };

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || "");

export const pool =
  globalForPg.pool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    // Hosted databases (Neon) need SSL with a checked certificate; a database
    // on this computer doesn't use SSL
    ssl: isLocal ? false : true,
    // Prisma sends times without a time zone, so the database must read them
    // as UTC. Neon already runs in UTC; a database on this computer may not.
    ...(isLocal ? { options: "-c TimeZone=UTC" } : {}),

    // On Vercel every running function has its own pool, so keep each small;
    // Neon's pooled address (DATABASE_URL with "-pooler") shares them out.
    max: process.env.VERCEL ? 3 : 20,
    // On Vercel, close idle connections soon so a finished function can sleep
    idleTimeoutMillis: process.env.VERCEL ? 5000 : 30000,
    // Hosted databases can need a few seconds to wake up
    connectionTimeoutMillis: 15000,
  });

// On Vercel (Fluid compute) this keeps a function alive just long enough to
// close its idle connections cleanly. Elsewhere it does nothing.
if (process.env.VERCEL) attachDatabasePool(pool);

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
