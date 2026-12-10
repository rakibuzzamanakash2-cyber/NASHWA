import nodemailer from "nodemailer";

interface Mail {
  to: string;
  subject: string;
  html: string;
}

// Sends through Brevo's web API when BREVO_API_KEY is set, because some hosts
// block normal email ports. Otherwise it uses the Gmail account in .env.
export async function sendMail({ to, subject, html }: Mail) {
  const from = process.env.EMAIL_USER;
  if (!from) throw new Error("EMAIL_USER is not set");

  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Nashwa Team", email: from },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Brevo refused the email: ${res.status} ${await res.text()}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: from, pass: process.env.EMAIL_PASS },
    connectionTimeout: 15_000,
  });
  await transporter.sendMail({ from: `"Nashwa Team" <${from}>`, to, subject, html });
}
