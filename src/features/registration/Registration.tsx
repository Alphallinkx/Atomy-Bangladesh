import { getMessages } from "next-intl/server";

import { localeUrl } from "@/config/site";
import type en from "@/content/messages/en.json";
import { RegistrationExperience } from "@/features/registration/RegistrationExperience";
import type { Locale } from "@/i18n/routing";
import { cmsMessages, getPublicImages, mediaUrl } from "@/lib/server/cms-store";
import { metaEnabled } from "@/lib/server/delivery";

export async function Registration({ locale }: { locale: Locale }) {
  const [copy, otherCopy, images] = await Promise.all([
    getMessages(),
    cmsMessages(locale === "en" ? "bn" : "en"),
    getPublicImages(),
  ]);
  const messages = copy as typeof en;
  return (
    <RegistrationExperience
      locale={locale}
      copy={messages.form}
      otherErrors={otherCopy.form.errors}
      popup={messages.registrationPopup}
      heroImage={images.hero ? mediaUrl(images.hero.id) : undefined}
      siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
      analyticsEnabled={metaEnabled()}
      shareUrl={localeUrl(locale)}
    />
  );
}
