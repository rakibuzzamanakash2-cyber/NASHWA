import type { PoolClient } from "pg";
import pool from "./pool";

// Runs several queries as one step: either all of them are saved or none.
// They must share one connection, so use the client passed in, not the pool.
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
