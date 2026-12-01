import { ArrowUpRight, Globe2 } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { LocaleSwitch } from "@/components/layout/LocaleSwitch";
import { buttonVariants } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import type { Locale } from "@/i18n/routing";
import { getPublicImages } from "@/lib/server/cms-store";

export async function Header({
  locale,
  privacy = false,
}: {
  locale: Locale;
  privacy?: boolean;
}) {
  const t = await getTranslations("nav");
  const { logo } = await getPublicImages();
  const register = privacy ? `/${locale}#register` : "#register";
  return (
    <>
      <a href="#main" className="skip-link">
        {t("skip")}
      </a>
      <header
        className={privacy ? "site-header" : "site-header header-overlay"}
        data-header
      >
        <div className="wrap header-inner">
          <a className="brand-link" href={`/${locale}`}>
            <Logo image={logo} />
            <span className="brand-tagline">{t("tagline")}</span>
          </a>
          <nav
            className="header-actions"
            aria-label={locale === "bn" ? "প্রধান নেভিগেশন" : "Main navigation"}
          >
            <span className="global-badge">
              <Globe2 size={16} aria-hidden="true" />
              {t("global")}
            </span>
            <LocaleSwitch locale={locale} path={privacy ? "/privacy" : ""} />
            <a
              className={buttonVariants()}
              href={register}
              aria-label={t("register")}
            >
              <span>{t("register")}</span>
              <ArrowUpRight aria-hidden="true" size={16} />
            </a>
          </nav>
        </div>
      </header>
    </>
  );
}
