import pool from "./pool";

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
    // every table in the database, including Prisma's and the old update list
    const tables = await client.query(`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`);
    for (const { tablename } of tables.rows) {
      await client.query(`DROP TABLE IF EXISTS public."${tablename}" CASCADE`);
    }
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
