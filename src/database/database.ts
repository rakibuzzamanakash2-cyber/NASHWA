import { INSTITUTIONS } from "./institutions";
import pool from "./pool";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
import * as dotenv from "dotenv";
import {
  Users,
  Session,
  OTP,
  PartnerUniversity,
  Shop,
  ShopFollow,
  ShopJoinUniversity,
  UniversityFavorite,
  Product,
  ProductImage,
  ProductReaction,
  ProductSave,
  ProductComment,
  CommentReaction,
  ProductReview,
  OrderRequest,
  OrderRequestItem,
  ChatMessage,
  Notification,
  CampusEvent,
  EventProduct,
  EventInterest,
  Report,
} from "./table";
import { runMigrations } from "./migrations";

dotenv.config();

// Creates the first admin account. It never uses a built-in password and
// never changes an admin that already exists.
async function seedAdmin(client: PoolClient) {
  const existing = await client.query(
    "SELECT email, password_hash FROM users WHERE role = 'admin' LIMIT 1",
  );
  if ((existing.rowCount ?? 0) > 0) {
    const { email, password_hash } = existing.rows[0];
    console.log(`👤 Admin already exists: ${email}`);
    if (password_hash && (await bcrypt.compare("admin123", password_hash))) {
      console.warn("⚠️  This admin still uses the old default password. Change it now.");
    }
    return;
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    console.warn(
      "⚠️  No admin created. Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env, then run npm run db again.",
    );
    return;
  }

  const taken = await client.query("SELECT 1 FROM users WHERE email = $1", [email]);
  if ((taken.rowCount ?? 0) > 0) {
    console.warn(`⚠️  No admin created. ${email} already belongs to a customer account.`);
    return;
  }

  await client.query(
    `INSERT INTO users (uid, username, email, password_hash, role, is_verified)
     VALUES ($1, 'Admin', $2, $3, 'admin', TRUE)`,
    [crypto.randomUUID(), email, await bcrypt.hash(password, 12)],
  );
  console.log(`👤 Admin created: ${email}`);
}

async function run() {
  const client = await pool.connect();
  let failed = false;
  try {
    await client.query("BEGIN");

    console.log("🏗  Creating missing tables...");
    await client.query(Users);
    await client.query(PartnerUniversity);
    await client.query(Shop);
    await client.query(Session);
    await client.query(OTP);
    await client.query(ShopFollow);
    await client.query(ShopJoinUniversity);
    await client.query(UniversityFavorite);
    await client.query(Product);
    await client.query(ProductImage);
    await client.query(ProductReaction);
    await client.query(ProductSave);
    await client.query(ProductComment);
    await client.query(CommentReaction);
    await client.query(ProductReview);
    await client.query(OrderRequest);
    await client.query(OrderRequestItem);
    await client.query(ChatMessage);
    await client.query(Notification);
    await client.query(CampusEvent);
    await client.query(EventProduct);
    await client.query(EventInterest);
    await client.query(Report);
    await runMigrations(client);
    console.log("✅ Tables ready. Existing data was kept.");

    await seedAdmin(client);

    // Bangladesh's institutions: universities, polytechnics, colleges, schools.
    // New ones are added; ones already there keep their name and only get a
    // missing type, short name or city filled in.
    const cols = [
      INSTITUTIONS.map((i) => i.uid),
      INSTITUTIONS.map((i) => i.name),
      INSTITUTIONS.map((i) => i.shortName),
      INSTITUTIONS.map((i) => i.type),
      INSTITUTIONS.map((i) => i.city),
    ];
    await client.query(
      `INSERT INTO partner_university (university_uid, university_name, short_name, institution_type, city)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[])
       ON CONFLICT DO NOTHING`,
      cols,
    );
    await client.query(
      `UPDATE partner_university p
       SET institution_type = CASE WHEN p.institution_type = 'other' THEN s.type ELSE p.institution_type END,
           short_name = COALESCE(p.short_name, s.short_name),
           city = COALESCE(p.city, s.city)
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[]) AS s(uid, name, short_name, type, city)
       WHERE p.university_uid = s.uid`,
      cols,
    );
    console.log(`🏫 ${INSTITUTIONS.length} institutions ready.`);

    await client.query("COMMIT");
    console.log("🎉 Database ready! Run npm run dev to start.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ DB setup error:", err);
    failed = true;
  } finally {
    client.release();
    await pool.end();
  }
  process.exit(failed ? 1 : 0);
}

run();
