import bcrypt from "bcryptjs";
import pool from "@/database/pool";

const MAX_ATTEMPTS = 5;

type OTPResult = { ok: true; email: string } | { ok: false; status: number; message: string };

// Checks an emailed code. Every try is counted first, so a code stops
// working after a few wrong guesses. A correct code can be used only once.
export async function checkOTP(uid: string, purpose: string, otp: unknown): Promise<OTPResult> {
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
    return { ok: false, status: 400, message: "Please enter the 6-digit code." };
  }

  const res = await pool.query(
    `UPDATE otp SET attempts = attempts + 1
     WHERE user_uid = $1 AND purpose = $2
     RETURNING otp_id, email, otp_hash, expires_at, attempts`,
    [uid, purpose],
  );
  const row = res.rows[0];
  if (!row) {
    return { ok: false, status: 404, message: "This code is no longer valid. Please request a new one." };
  }
  if (row.attempts > MAX_ATTEMPTS) {
    return { ok: false, status: 429, message: "Too many wrong codes. Please request a new one." };
  }
  if (new Date() > row.expires_at) {
    return { ok: false, status: 410, message: "This code has expired. Tap \"Send a new code\" to get another one." };
  }
  if (!(await bcrypt.compare(otp, row.otp_hash))) {
    return { ok: false, status: 400, message: "That code is not right. Check your email and try again." };
  }

  const used = await pool.query("DELETE FROM otp WHERE otp_id = $1", [row.otp_id]);
  if (used.rowCount === 0) {
    return { ok: false, status: 409, message: "This code was already used." };
  }
  return { ok: true, email: row.email };
}
