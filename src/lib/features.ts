// Which optional services have their keys set. The site runs without them,
// but the parts that need them are switched off with a clear message
// instead of failing with "Internal server error".

const has = (...names: string[]) => names.every((name) => Boolean(process.env[name]));

export const features = {
  // Sign-up codes and password reset codes
  email: () => has("EMAIL_USER") && (has("EMAIL_PASS") || has("BREVO_API_KEY")),
  // "Continue with Google"
  google: () => has("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"),
  // Photo and document uploads
  uploads: () => has("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"),
  // Nashwa AI chat
  ai: () => has("OPENROUTER_API_KEY"),
};

// Names of the services that are off, for the start-up log
export function missingFeatures(): string[] {
  const off: string[] = [];
  if (!features.email()) off.push("email codes (EMAIL_USER, EMAIL_PASS)");
  if (!features.google()) off.push("Google login (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)");
  if (!features.uploads()) off.push("photo uploads (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)");
  if (!features.ai()) off.push("Nashwa AI (OPENROUTER_API_KEY)");
  return off;
}

// Shown when a code can't be emailed. Has a Bangla match in server-text.ts.
export const CODE_NOT_SENT =
  "We couldn't send the email code right now. Please try again later.";

// Shown when photo uploads are off. Has a Bangla match in server-text.ts.
export const UPLOADS_OFF = "Photo uploads aren't available yet. Please try again later.";
