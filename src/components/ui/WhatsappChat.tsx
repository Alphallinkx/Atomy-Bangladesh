import Image from "next/image";
import { getTranslations } from "next-intl/server";

function chatLink(contact: string) {
  const number = contact.replace(/[+\s().-]/g, "");
  if (/^[1-9]\d{6,14}$/.test(number)) return `https://wa.me/${number}`;

  try {
    const link = new URL(contact);
    if (
      link.origin === "https://wa.me" &&
      !link.username &&
      !link.password &&
      /^\/(?:[1-9]\d{6,14}|message\/[a-z\d]+)\/?$/i.test(link.pathname)
    ) {
      return link.href;
    }
  } catch {
    // A missing or invalid contact uses the WhatsApp launch page.
  }

  return null;
}

export async function WhatsAppChat() {
  const t = await getTranslations("nav");
  const link = chatLink(process.env.WHATSAPP_CONTACT?.trim() ?? "");

  return (
    <a
      className="whatsapp-chat"
      href={link ?? "https://wa.me/"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={link ? t("whatsappChatLabel") : t("whatsappOpen")}
    >
      <span className="whatsapp-chat-label" aria-hidden="true">
        {link && <span>{t("whatsappHelp")} </span>}
        <strong>{t(link ? "whatsappChat" : "whatsappOpen")}</strong>
      </span>
      <span className="whatsapp-chat-icon" aria-hidden="true">
        <Image src="/whatsapp-mark.svg" width={31} height={31} alt="" />
      </span>
    </a>
  );
}
