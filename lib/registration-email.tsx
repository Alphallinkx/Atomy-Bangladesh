import { Resend } from "resend";
import AdminRegistration from "@/emails/admin-registration";
import LeadConfirmation, {
  confirmationCopy,
  confirmationText,
} from "@/emails/lead-confirmation";
import { adminText } from "./email-content";
import { emailSettings } from "./email-settings";
import { interestLabels, type Lead } from "./lead";

export type DeliveryOutcome =
  | { providerMessageId?: string; errorCode?: undefined }
  | { errorCode: string; retryAfterSeconds?: number };

export async function sendRegistrationEmail(
  lead: Lead,
  channel: "admin" | "confirmation",
): Promise<DeliveryOutcome> {
  const settings = emailSettings();
  if (!settings) return { errorCode: "email_configuration" };

  const admin = channel === "admin";
  const recipients = admin
    ? settings.recipients
    : [lead.values.email].filter(Boolean);
  if (!recipients.length) return { errorCode: "email_missing_recipient" };

  const { data, error, headers } = await new Resend(
    settings.apiKey,
  ).emails.send(
    {
      from: settings.from,
      to: recipients,
      subject: admin
        ? `🆕 Atomy BD Registration: ${lead.values.name} – ${interestLabels[lead.values.interest]} (${lead.city})`
        : confirmationCopy(lead.values.language).subject,
      replyTo: admin ? lead.values.email || undefined : settings.contact,
      react: admin ? (
        <AdminRegistration lead={lead} />
      ) : (
        <LeadConfirmation
          name={lead.values.name}
          locale={lead.values.language}
        />
      ),
      text: admin
        ? adminText(lead)
        : confirmationText(lead.values.name, lead.values.language),
    },
    {
      idempotencyKey: `atomy/${channel}/${lead.id}`,
      signal: AbortSignal.timeout(12000),
    },
  );

  if (data?.id) return { providerMessageId: data.id };

  const name = error?.name;
  const retryAfter = Number(headers?.["retry-after"]);
  return {
    errorCode:
      name && /^[a-z_]{1,60}$/.test(name) ? `resend_${name}` : "email_failed",
    retryAfterSeconds:
      Number.isSafeInteger(retryAfter) && retryAfter > 0
        ? retryAfter
        : undefined,
  };
}
