import { getMessages } from "next-intl/server";

import { localeUrl } from "@/config/site";
import type en from "@/content/messages/en.json";
import { RegistrationExperience } from "@/features/registration/RegistrationExperience";
import type { Locale } from "@/i18n/routing";
import { cmsMessages, getPublicImages, mediaUrl } from "@/lib/server/cms-store";

export async function Registration({ locale }: { locale: Locale }) {
  const [copy, otherCopy, images] = await Promise.all([
    getMessages(),
    cmsMessages(locale === "en" ? "bn" : "en"),
    getPublicImages(),
  ]);
  const messages = copy as typeof en;
  const ids = {
    meta:
      process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.META_PIXEL_ID || "",
    ga: process.env.NEXT_PUBLIC_GA4_ID || process.env.GA4_ID || "",
  };
  return (
    <RegistrationExperience
      locale={locale}
      copy={messages.form}
      otherErrors={otherCopy.form.errors}
      popup={messages.registrationPopup}
      heroImage={images.hero ? mediaUrl(images.hero.id) : undefined}
      siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
      ids={ids}
      shareUrl={localeUrl(locale)}
    />
  );
}
