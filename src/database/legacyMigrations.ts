// FROZEN. The updates NASHWA used before Prisma (001 to 011). They only run on
// a database made the old way, to bring it up to date before Prisma takes it
// over. New changes go in prisma/schema.prisma and prisma/migrations, never here.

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
  {
    id: "002_platform_payments",
    sql: `
      ALTER TABLE shop ADD COLUMN IF NOT EXISTS debt_since TIMESTAMPTZ DEFAULT NULL;
      UPDATE shop SET debt_since = NOW() WHERE platform_debt > 0 AND debt_since IS NULL;

      CREATE TABLE IF NOT EXISTS platform_payment (
        payment_uid  VARCHAR(50) PRIMARY KEY,
        shop_uid     VARCHAR(50) NOT NULL REFERENCES shop(shop_uid) ON DELETE CASCADE,
        amount       NUMERIC(14,2) NOT NULL CHECK (amount > 0),
        method       VARCHAR(20) NOT NULL CHECK (method IN ('bkash', 'nagad', 'bank')),
        reference    VARCHAR(100) NOT NULL,
        status       VARCHAR(20) NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'approved', 'rejected')),
        reviewed_by  VARCHAR(50) REFERENCES users(uid) ON DELETE SET NULL,
        reviewed_at  TIMESTAMPTZ DEFAULT NULL,
        created_at   TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS platform_payment_one_pending
        ON platform_payment (shop_uid) WHERE status = 'pending';
      CREATE UNIQUE INDEX IF NOT EXISTS platform_payment_reference
        ON platform_payment (method, LOWER(reference)) WHERE status <> 'rejected';
    `,
  },
  {
    id: "003_otp_attempts",
    sql: `
      ALTER TABLE otp ADD COLUMN IF NOT EXISTS attempts INT NOT NULL DEFAULT 0;
      DELETE FROM otp;
      CREATE UNIQUE INDEX IF NOT EXISTS otp_one_per_purpose ON otp (user_uid, purpose);
    `,
  },
  {
    // Each admin login carries this number. Raising it ends every admin login
    // made before, on all devices.
    id: "004_admin_token_version",
    sql: `
      ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_token_version INT NOT NULL DEFAULT 0;
    `,
  },
  {
    // Older notifications get the same calm wording as new ones
    id: "005_notification_wording",
    sql: `
      UPDATE notification SET title = 'Order confirmed', body = 'The shop confirmed your order and will deliver it soon.'
        WHERE body = 'Your order has been confirmed! 🎉';
      UPDATE notification SET title = 'Order delivered', body = 'Your order was delivered. You can now review it.'
        WHERE body = 'Your order is completed! Thank you for your purchase.';
      UPDATE notification SET body = 'The shop cancelled your order.'
        WHERE body = 'Your order was cancelled.';
      UPDATE notification SET title = 'New order' WHERE title = 'New Order Request';
      UPDATE notification SET body = 'New order for ' || substr(body, 23) || '.'
        WHERE body LIKE 'New order request for %';
      UPDATE notification SET body = body || '.'
        WHERE body LIKE '% cancelled an order of %' AND body NOT LIKE '%.';
      UPDATE notification SET title = 'New follower' WHERE title = 'New Follower';
      UPDATE notification SET title = 'Product removed' WHERE title = 'Product Removed';
      UPDATE notification SET title = 'Thanks for your report' WHERE title = 'Report Resolved';
      UPDATE notification SET title = 'Report checked' WHERE title = 'Report Reviewed';
      UPDATE notification SET title = 'University request approved' WHERE title = 'Community Join Approved!';
      UPDATE notification SET title = 'University request not approved' WHERE title = 'Community Join Rejected';
      UPDATE notification SET title = 'Added to the event' WHERE title = 'Product Approved for Event!';
      UPDATE notification SET title = 'Not added to the event' WHERE title = 'Product Rejected for Event';
    `,
  },
  {
    // The sales report reads a shop's orders by date; without these every
    // report would read the whole order table.
    id: "006_order_report_indexes",
    sql: `
      CREATE INDEX IF NOT EXISTS order_request_shop_created ON order_request (shop_uid, created_at);
      CREATE INDEX IF NOT EXISTS order_request_item_order ON order_request_item (order_uid);
    `,
  },
  {
    // Product moderation: a product with 3 reports is hidden until an admin
    // checks it ("under_review"), and an admin can terminate any product.
    // removed_by tells a product its seller deleted from one Nashwa took down.
    id: "007_product_moderation",
    sql: `
      ALTER TABLE product DROP CONSTRAINT IF EXISTS product_status_check;
      ALTER TABLE product ADD CONSTRAINT product_status_check
        CHECK (status IN ('active', 'removed', 'blocked', 'event_pending', 'under_review'));
      ALTER TABLE product ADD COLUMN IF NOT EXISTS status_before_review VARCHAR(20);
      ALTER TABLE product ADD COLUMN IF NOT EXISTS removed_by VARCHAR(10);
      ALTER TABLE product ADD COLUMN IF NOT EXISTS removed_reason TEXT;
      ALTER TABLE product ADD COLUMN IF NOT EXISTS removed_at TIMESTAMPTZ;
      UPDATE product SET removed_by = 'admin'
        WHERE status = 'removed' AND removed_by IS NULL
          AND product_uid IN (SELECT product_uid FROM report WHERE action_taken = 'removed_post');
      UPDATE product SET removed_by = 'owner' WHERE status = 'removed' AND removed_by IS NULL;
      CREATE INDEX IF NOT EXISTS report_open_by_product ON report (product_uid) WHERE status = 'pending';
    `,
  },
  {
    // Universities become institutions of every kind (colleges, schools,
    // polytechnics...), and people can ask to add a missing one: it waits as
    // 'pending' until an admin approves it.
    id: "008_institutions",
    sql: `
      ALTER TABLE partner_university ADD COLUMN IF NOT EXISTS institution_type VARCHAR(30) NOT NULL DEFAULT 'other';
      ALTER TABLE partner_university ADD COLUMN IF NOT EXISTS short_name VARCHAR(30);
      ALTER TABLE partner_university ADD COLUMN IF NOT EXISTS city VARCHAR(60);
      ALTER TABLE partner_university ADD COLUMN IF NOT EXISTS status VARCHAR(10) NOT NULL DEFAULT 'approved';
      ALTER TABLE partner_university ADD COLUMN IF NOT EXISTS requested_by VARCHAR(50) REFERENCES users(uid) ON DELETE SET NULL;
      ALTER TABLE partner_university DROP CONSTRAINT IF EXISTS partner_university_type_check;
      ALTER TABLE partner_university ADD CONSTRAINT partner_university_type_check CHECK (institution_type IN
        ('public_university', 'private_university', 'international_university', 'polytechnic', 'medical_college', 'college', 'school', 'other'));
      ALTER TABLE partner_university DROP CONSTRAINT IF EXISTS partner_university_status_check;
      ALTER TABLE partner_university ADD CONSTRAINT partner_university_status_check CHECK (status IN ('approved', 'pending'));
      -- the same institution can't be added twice under another id
      CREATE UNIQUE INDEX IF NOT EXISTS partner_university_name_unique ON partner_university (lower(university_name));
    `,
  },
  {
    id: "009_shop_controls",
    sql: `
      -- 'hidden': the seller took it off the shop for now and can show it again
      ALTER TABLE product DROP CONSTRAINT IF EXISTS product_status_check;
      ALTER TABLE product ADD CONSTRAINT product_status_check
        CHECK (status IN ('active', 'hidden', 'removed', 'blocked', 'event_pending', 'under_review'));
      -- empty means the seller doesn't count stock
      ALTER TABLE product ADD COLUMN IF NOT EXISTS stock_count INT;
      ALTER TABLE product DROP CONSTRAINT IF EXISTS product_stock_check;
      ALTER TABLE product ADD CONSTRAINT product_stock_check CHECK (stock_count IS NULL OR stock_count >= 0);
      -- orders that took items from stock give them back if cancelled
      ALTER TABLE order_request ADD COLUMN IF NOT EXISTS stock_taken BOOLEAN NOT NULL DEFAULT FALSE;
      -- holiday mode: the shop stays visible but takes no orders
      ALTER TABLE shop ADD COLUMN IF NOT EXISTS is_paused BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE shop ADD COLUMN IF NOT EXISTS pause_note VARCHAR(200);
      ALTER TABLE shop ADD COLUMN IF NOT EXISTS paused_until DATE;
    `,
  },
  {
    id: "010_events",
    sql: `
      -- which institution an event is at, and what kind of event it is
      ALTER TABLE campus_event ADD COLUMN IF NOT EXISTS university_uid VARCHAR(50)
        REFERENCES partner_university(university_uid) ON DELETE SET NULL;
      ALTER TABLE campus_event ADD COLUMN IF NOT EXISTS event_kind VARCHAR(20) NOT NULL DEFAULT 'other';
      ALTER TABLE campus_event DROP CONSTRAINT IF EXISTS campus_event_kind_check;
      ALTER TABLE campus_event ADD CONSTRAINT campus_event_kind_check CHECK (event_kind IN
        ('food_feast', 'pitha_utsob', 'carnival', 'fair', 'cultural', 'other'));
      -- older events saved the university only as a name
      UPDATE campus_event e SET university_uid = pu.university_uid
        FROM partner_university pu
        WHERE e.university_uid IS NULL AND e.host_name IS NOT NULL
          AND lower(pu.university_name) = lower(e.host_name);
      CREATE INDEX IF NOT EXISTS campus_event_university_idx ON campus_event (university_uid);
      CREATE INDEX IF NOT EXISTS campus_event_ends_idx ON campus_event (ends_at);
      -- people who plan to go
      CREATE TABLE IF NOT EXISTS event_interest (
        event_uid   VARCHAR(50) REFERENCES campus_event(event_uid) ON DELETE CASCADE,
        user_uid    VARCHAR(50) REFERENCES users(uid) ON DELETE CASCADE,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (event_uid, user_uid)
      );
    `,
  },
  {
    id: "011_commission",
    sql: `
      -- site-wide settings, like the default Nashwa fee
      CREATE TABLE IF NOT EXISTS platform_setting (
        key         VARCHAR(60) PRIMARY KEY,
        value       TEXT NOT NULL,
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
      INSERT INTO platform_setting (key, value) VALUES ('default_commission_percent', '5')
        ON CONFLICT (key) DO NOTHING;
      -- a shop's own fee; empty means it pays the default
      ALTER TABLE shop ADD COLUMN IF NOT EXISTS commission_percent NUMERIC(5,2);
      ALTER TABLE shop DROP CONSTRAINT IF EXISTS shop_commission_check;
      ALTER TABLE shop ADD CONSTRAINT shop_commission_check
        CHECK (commission_percent IS NULL OR (commission_percent >= 0 AND commission_percent <= 50));
      -- the rate each order was charged, so later changes don't rewrite the past
      ALTER TABLE order_request ADD COLUMN IF NOT EXISTS fee_percent NUMERIC(5,2);
      UPDATE order_request SET fee_percent = ROUND(platform_fee / subtotal * 100, 2)
        WHERE fee_percent IS NULL AND subtotal > 0;
      -- who changed which rate, and when
      CREATE TABLE IF NOT EXISTS commission_change (
        id           SERIAL PRIMARY KEY,
        shop_uid     VARCHAR(50) REFERENCES shop(shop_uid) ON DELETE CASCADE,
        old_percent  NUMERIC(5,2),
        new_percent  NUMERIC(5,2),
        changed_by   VARCHAR(50),
        note         VARCHAR(200),
        created_at   TIMESTAMPTZ DEFAULT NOW()
      );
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
