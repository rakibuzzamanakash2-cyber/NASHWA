import pool from "@/database/pool";
import bcrypt from "bcryptjs";
import crypto from 'crypto';
import { mail_verifyAccountOTP, mail_passwordResetOTP, mail_changeEmailOTP } from "./mail";
import { features } from "@/lib/features";

// Thrown when the email with the code could not go out (email keys missing
// or Gmail refused). Routes answer it with CODE_NOT_SENT instead of a 500.
export class CodeNotSentError extends Error {}

export async function sendOTP(
  email: string,
  user_uid: string,
  purpose: "verify-account" | "password-reset" | "change-email",
  otp_exp: number,
) {
  if (!features.email()) {
    console.error("Can't send an email code: EMAIL_USER and EMAIL_PASS are not set.");
    throw new CodeNotSentError("Email is not set up");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOTP = await bcrypt.hash(otp, 12);
  const otpExpiry = new Date(Date.now() + otp_exp * 60 * 1000);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "DELETE FROM otp WHERE purpose = $1 AND user_uid = $2",
      [purpose, user_uid],
    );

    await client.query(
      "INSERT INTO otp (email, otp_hash, expires_at, purpose, user_uid) VALUES ($1, $2, $3, $4, $5)",
      [email, hashedOTP, otpExpiry, purpose, user_uid],
    );

    switch (purpose) {
      case "password-reset":
        await mail_passwordResetOTP(email, otp, otp_exp);
        break;
      case "verify-account":
        await mail_verifyAccountOTP(email, otp, otp_exp);
        break;
      case "change-email":
        await mail_changeEmailOTP(email, otp, otp_exp);
        break;
    }

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    throw new CodeNotSentError("Failed to process OTP");
  } finally {
    client.release();
  }
}
