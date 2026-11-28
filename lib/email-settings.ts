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
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.FROM_EMAIL?.trim();
  const recipients = adminRecipients();
  if (
    !apiKey ||
    !from ||
    !recipients.length ||
    recipients.some((email) => !address.safeParse(email).success)
  ) {
    return null;
  }
  return {
    apiKey,
    from,
    recipients,
    contact: process.env.CONTACT_EMAIL?.trim() || undefined,
  };
}
