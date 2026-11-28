import { getMessages } from "next-intl/server";
import { Send } from "lucide-react";
import { localeUrl } from "@/config/site";
import type { Locale } from "@/i18n/routing";
import type en from "@/messages/en.json";
import { DeferredRegistration } from "./deferred-registration";

export async function Registration({ locale }: { locale: Locale }) {
  const messages = (await getMessages()) as typeof en;
  const ids = {
    meta:
      process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.META_PIXEL_ID || "",
    ga: process.env.NEXT_PUBLIC_GA4_ID || process.env.GA4_ID || "",
  };
  return (
    <section
      id="register"
      className="registration"
      aria-labelledby="registration-heading"
    >
      <div className="registration-shell" data-reveal="panel">
        <div className="registration-head">
          <div className="form-head-icon">
            <Send size={21} aria-hidden="true" />
          </div>
          <div>
            <p className="form-eyebrow">{messages.form.eyebrow}</p>
            <h2 id="registration-heading">{messages.form.title}</h2>
            <p className="form-second" lang={locale === "en" ? "bn" : "en"}>
              {messages.form.subtitle}
            </p>
          </div>
        </div>
        <DeferredRegistration
          locale={locale}
          copy={messages.form}
          otherErrors={
            locale === "en"
              ? (await import("@/messages/bn.json")).default.form.errors
              : (await import("@/messages/en.json")).default.form.errors
          }
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
          ids={ids}
          shareUrl={localeUrl(locale)}
        />
      </div>
    </section>
  );
}
