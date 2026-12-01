import "server-only";

import nodemailer from "nodemailer";
import { render } from "react-email";
import { Resend } from "resend";

import AdminRegistration from "@/emails/AdminRegistration";
import LeadConfirmation, {
  confirmationCopy,
  confirmationText,
} from "@/emails/LeadConfirmation";
import { interestLabels, type Lead } from "@/features/registration/lead";
import { adminText } from "@/lib/server/email-content";
import { emailSettings } from "@/lib/server/email-settings";

export type DeliveryOutcome =
  | { providerMessageId?: string; errorCode?: undefined }
  | { errorCode: string; retryAfterSeconds?: number };

export async function sendRegistrationEmail(
  lead: Lead,
  channel: "admin" | "confirmation",
  copy = confirmationCopy(lead.values.language),
): Promise<DeliveryOutcome> {
  const settings = emailSettings();
  if (!settings) return { errorCode: "email_configuration" };

  const admin = channel === "admin";
  const recipients = admin
    ? settings.recipients
    : [lead.values.email].filter(Boolean);
  if (!recipients.length) return { errorCode: "email_missing_recipient" };

  const react = admin ? (
    <AdminRegistration lead={lead} />
  ) : (
    <LeadConfirmation
      name={lead.values.name}
      locale={lead.values.language}
      copy={copy}
    />
  );
  const subjectField = (value: string) => value.replace(/[\r\n]/g, " ");
  const message = {
    from: settings.from,
    to: recipients,
    subject: admin
      ? `🆕 Atomy BD Registration: ${subjectField(lead.values.name)} – ${interestLabels[lead.values.interest]} (${subjectField(lead.city)})`
      : subjectField(copy.subject),
    replyTo: admin ? lead.values.email || undefined : settings.contact,
    text: admin
      ? adminText(lead)
      : confirmationText(lead.values.name, lead.values.language, copy),
  };

  if (settings.provider === "namecheap") {
    const transport = nodemailer.createTransport({
      ...settings.smtp,
      connectionTimeout: 7500,
      greetingTimeout: 7500,
      socketTimeout: 12000,
    });
    try {
      const result = await transport.sendMail({
        ...message,
        html: await render(react),
        messageId: `<atomy.${channel}.${lead.id}@${settings.smtp.auth.user.split("@")[1]}>`,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      // If the primary inbox accepted the message, do not resend it for a rejected CC address.
      const primary = recipients[0]?.toLowerCase();
      return result.accepted.some(
        (recipient) => String(recipient).toLowerCase() === primary,
      )
        ? { providerMessageId: result.messageId }
        : { errorCode: "smtp_primary_recipient_rejected" };
    } catch (error) {
      const smtpCode = (error as { responseCode?: unknown }).responseCode;
      return {
        errorCode:
          typeof smtpCode === "number" && smtpCode >= 400 && smtpCode <= 599
            ? `smtp_${smtpCode}`
            : "smtp_delivery_failed",
      };
    } finally {
      transport.close();
    }
  }

  const { data, error, headers } = await new Resend(
    settings.apiKey,
  ).emails.send(
    { ...message, react },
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
