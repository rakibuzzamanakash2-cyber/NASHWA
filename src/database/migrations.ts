import type { PoolClient } from "pg";

// Changes for databases that already exist. Each one runs once, in order,
// and never deletes data. Add new ones at the end; don't edit old ones.
const migrations: { id: string; sql: string }[] = [
  {
    id: "001_chat_order_forms",
    sql: `
      ALTER TABLE chat_message ADD COLUMN IF NOT EXISTS form_data JSONB DEFAULT NULL;
      ALTER TABLE chat_message DROP CONSTRAINT IF EXISTS chat_message_message_type_check;
      ALTER TABLE chat_message ADD CONSTRAINT chat_message_message_type_check
        CHECK (message_type IN ('text', 'image', 'product_ref', 'order_form'));
    `,
  },
];

export async function runMigrations(client: PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migration (
      id          VARCHAR(100) PRIMARY KEY,
      applied_at  TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  const done = await client.query("SELECT id FROM schema_migration");
  const applied = new Set(done.rows.map((row) => row.id));

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue;
    await client.query(migration.sql);
    await client.query("INSERT INTO schema_migration (id) VALUES ($1)", [
      migration.id,
    ]);
    console.log(`Applied update: ${migration.id}`);
  }
}
