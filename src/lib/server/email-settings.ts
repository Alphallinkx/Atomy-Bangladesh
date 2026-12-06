import "server-only";

import { z } from "zod/mini";

const defaultAdminEmail = "ahmadmanan404@gmail.com";
const address = z.email();

export function adminRecipients(value = process.env.ADMIN_EMAIL) {
  const recipients = (value?.trim() || defaultAdminEmail)
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  return [...new Set(recipients)];
}

export function emailSettings() {
  const recipients = adminRecipients();
  if (
    !recipients.length ||
    recipients.some((email) => !address.safeParse(email).success)
  )
    return null;
  const contact = process.env.CONTACT_EMAIL?.trim() || undefined;
  const from = process.env.FROM_EMAIL?.trim();
  const user = process.env.SMTP_USER?.trim();
  const provider =
    process.env.EMAIL_PROVIDER?.trim() || (user ? "namecheap" : "resend");

  if (provider === "namecheap") {
    const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
    const port = Number(process.env.SMTP_PORT?.trim() || 465);
    if (
      !user ||
      !address.safeParse(user).success ||
      !pass ||
      ![465, 587].includes(port)
    )
      return null;
    return {
      provider,
      from: from || `Atomy Bangladesh <${user}>`,
      recipients,
      contact,
      smtp: {
        host: process.env.SMTP_HOST?.trim() || "mail.privateemail.com",
        port,
        secure: port === 465,
        requireTLS: port === 587,
        auth: { user, pass },
      },
    } as const;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (provider !== "resend" || !apiKey || !from) return null;
  return { provider, apiKey, from, recipients, contact } as const;
}
