import pool from "./pool";
import { DropAll } from "./table";

// Deletes every NASHWA table. Run: npm run ddb -- --delete-everything
async function dropTables() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to delete tables in production.");
    process.exit(1);
  }
  if (!process.argv.includes("--delete-everything")) {
    console.error(
      "This deletes all shops, users, orders and messages.\n" +
        "If you are sure, run: npm run ddb -- --delete-everything",
    );
    process.exit(1);
  }

  const client = await pool.connect();
  let failed = false;
  try {
    await client.query("BEGIN");
    await client.query(DropAll);
    await client.query("COMMIT");
    console.log("All tables deleted. Run npm run db to create them again.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error deleting tables:", error);
    failed = true;
  } finally {
    client.release();
    await pool.end();
  }
  process.exit(failed ? 1 : 0);
}

dropTables();
