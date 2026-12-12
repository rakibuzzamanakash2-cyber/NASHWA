import { createHash } from "crypto";
import pool from "@/database/pool";
import { features } from "@/lib/features";
import { siteUrl } from "@/lib/siteUrl";

// Keeps a list of errors the live site runs into, so an admin can see and fix
// them. The same error counts up on one row. A new error, or one that comes
// back after being marked fixed, sends the admins one email.

const MESSAGE_MAX = 1000;
const STACK_MAX = 4000;
// No more than this many alert emails an hour, whatever happens
const EMAILS_PER_HOUR = 10;

export interface ErrorReport {
  source: "server" | "browser";
  message: string;
  stack?: string | null;
  route?: string | null;
  method?: string | null;
  digest?: string | null;
}

// Ids and numbers change between requests; the error is still the same one
const normalize = (text: string) =>
  text
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id")
    .replace(/\d+/g, "0")
    .slice(0, 300);

export function cleanRoute(path: string | null | undefined): string | null {
  if (!path) return null;
  return normalize(path.split("?")[0]).slice(0, 300) || "/";
}

export function fingerprintOf(report: Pick<ErrorReport, "source" | "message" | "route">): string {
  return createHash("sha256")
    .update(`${report.source}|${report.route ?? ""}|${normalize(report.message)}`)
    .digest("hex");
}

// Saves an error. Never throws: reporting a problem must not cause another.
export async function recordError(report: ErrorReport): Promise<void> {
  try {
    const message = (report.message || "Unknown error").slice(0, MESSAGE_MAX);
    const route = cleanRoute(report.route);
    const fingerprint = fingerprintOf({ source: report.source, message, route });

    const res = await pool.query(
      `WITH before AS (SELECT fixed_at FROM site_error WHERE fingerprint = $1)
       INSERT INTO site_error (fingerprint, source, message, stack, route, method, digest)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (fingerprint) DO UPDATE SET
         count = site_error.count + 1,
         last_seen = NOW(),
         stack = COALESCE(EXCLUDED.stack, site_error.stack),
         digest = COALESCE(EXCLUDED.digest, site_error.digest),
         fixed_at = NULL
       RETURNING (xmax = 0) AS is_new,
                 (SELECT fixed_at FROM before) IS NOT NULL AS came_back,
                 last_emailed_at`,
      [
        fingerprint,
        report.source,
        message,
        report.stack ? report.stack.slice(0, STACK_MAX) : null,
        route,
        report.method?.slice(0, 10) ?? null,
        report.digest?.slice(0, 100) ?? null,
      ],
    );
    const row = res.rows[0];
    if (row && (row.is_new || row.came_back)) {
      await emailAdmins(fingerprint, { ...report, message, route });
    }
  } catch (error) {
    console.error("Couldn't save the site error:", error instanceof Error ? error.message : error);
  }
}

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function emailAdmins(fingerprint: string, report: ErrorReport) {
  if (!features.email()) return;

  const recent = await pool.query(
    "SELECT COUNT(*)::int AS n FROM site_error WHERE last_emailed_at > NOW() - INTERVAL '1 hour'",
  );
  if (recent.rows[0].n >= EMAILS_PER_HOUR) return;

  // ALERT_EMAIL if set, otherwise every admin account
  const to = process.env.ALERT_EMAIL
    ? [process.env.ALERT_EMAIL]
    : (await pool.query("SELECT email FROM users WHERE role = 'admin'")).rows.map((r) => r.email as string);
  if (to.length === 0) return;

  const { sendMail } = await import("@/lib/sendMail");
  const link = siteUrl("/admin/errors");
  const html = `
    <p>Nashwa ran into ${report.source === "browser" ? "an error in a visitor's browser" : "a server error"}.</p>
    <p><b>${escape(report.message)}</b></p>
    <p>Page: ${escape(report.route ?? "unknown")}${report.method ? ` (${escape(report.method)})` : ""}</p>
    <p><a href="${link}">See it in the admin panel</a>. You'll get one email per new error, not one per time it happens.</p>`;

  await pool.query("UPDATE site_error SET last_emailed_at = NOW() WHERE fingerprint = $1", [fingerprint]);
  for (const address of to) {
    try {
      await sendMail({ to: address, subject: `Nashwa error: ${report.message.slice(0, 80)}`, html });
    } catch (error) {
      console.error("Couldn't email the error alert:", error instanceof Error ? error.message : error);
    }
  }
}
