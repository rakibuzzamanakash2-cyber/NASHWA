// npm run db: gets the database ready, then adds the first admin and the list
// of institutions. Safe to run again; it never deletes data.
//
//   - A new, empty database (like a new Neon one): Prisma creates every table.
//   - A database made before Prisma: it is brought up to date the old way,
//     then Prisma is told its first migration is already there.
//   - A database Prisma already manages: only new migrations run.
import "dotenv/config";
import { execSync } from "node:child_process";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
import pool from "./pool";
import { INSTITUTIONS } from "./institutions";
import { runMigrations } from "./legacyMigrations";

const FIRST_MIGRATION = "0_init";

function prismaCli(args: string) {
  execSync(`npx prisma ${args}`, { stdio: "inherit" });
}

async function tableExists(client: PoolClient, name: string) {
  const res = await client.query(`SELECT to_regclass($1) IS NOT NULL AS found`, [`public.${name}`]);
  return res.rows[0].found as boolean;
}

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

// Bangladesh's institutions: universities, polytechnics, colleges, schools.
// New ones are added; ones already there keep their name and only get a
// missing type, short name or city filled in.
async function seedInstitutions(client: PoolClient) {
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
}

async function run() {
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL is missing. Add it to .env first.");
    process.exit(1);
  }

  let failed = false;
  try {
    // 1. Look at what is there
    const client = await pool.connect();
    let state: "new" | "old" | "prisma";
    try {
      const managed = await tableExists(client, "_prisma_migrations");
      const hasTables = await tableExists(client, "users");
      if (managed) state = "prisma";
      else if (!hasTables) state = "new";
      else if (await tableExists(client, "schema_migration")) state = "old";
      else {
        throw new Error(
          "This database has NASHWA tables but no record of how they were made. Back it up and ask before continuing.",
        );
      }

      // 2. A database from before Prisma: finish the old updates first
      if (state === "old") {
        console.log("🏗  Bringing the older database up to date...");
        await client.query("BEGIN");
        await runMigrations(client);
        await client.query("COMMIT");
      }
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    // 3. Hand it to Prisma
    if (state === "old") {
      console.log("🔁 Telling Prisma the tables already exist...");
      prismaCli(`migrate resolve --applied ${FIRST_MIGRATION}`);
    }
    console.log(state === "new" ? "🏗  Creating the tables..." : "🏗  Running new migrations...");
    prismaCli("migrate deploy");
    console.log("✅ Tables ready. Existing data was kept.");

    // 4. First admin and the institutions
    const seed = await pool.connect();
    try {
      await seed.query("BEGIN");
      await seedAdmin(seed);
      await seedInstitutions(seed);
      await seed.query("COMMIT");
    } catch (error) {
      await seed.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      seed.release();
    }
    console.log("🎉 Database ready! Run npm run dev to start.");
  } catch (error) {
    console.error("❌ DB setup error:", error instanceof Error ? error.message : error);
    failed = true;
  } finally {
    await pool.end();
  }
  process.exit(failed ? 1 : 0);
}

run();
