// Runs once when the server starts (on Vercel: when a function starts).
// Stops early with a clear message if a setting the site can't run without is missing.
import { missingFeatures } from "@/lib/features";

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const production = process.env.NODE_ENV === "production";
  const missing = ["DATABASE_URL", "JWT_SECRET"].filter((name) => !process.env[name]);
  const hasAddress = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!hasAddress) missing.push("NEXT_PUBLIC_BASE_URL");

  const problems: string[] = [];
  if (missing.length > 0) problems.push(`Add these settings first: ${missing.join(", ")}`);
  if (production && process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    problems.push("JWT_SECRET must have at least 32 characters.");
  }
  if (problems.length > 0) throw new Error(`Nashwa can't start. ${problems.join(" ")}`);

  const off = missingFeatures();
  if (off.length > 0) {
    console.warn(`These parts are switched off until their keys are added: ${off.join("; ")}.`);
  }

  if (!process.env.ABLY_API_KEY) {
    console.warn("ABLY_API_KEY is not set: live chat and notifications fall back to checking every few seconds.");
  }
}
