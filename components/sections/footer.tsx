import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import localFont from "next/font/local";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import type { Locale } from "@/i18n/routing";

const script = localFont({
  src: "../../app/fonts/dancing-script-600.woff2",
  weight: "600",
  display: "swap",
  preload: false,
  variable: "--font-footer-script",
});

export async function FinalCta() {
  const t = await getTranslations("final");
  return (
    <section
      className="final-cta wrap"
      data-reveal
      aria-labelledby="final-heading"
    >
      <div className="final-cta-inner">
        <div>
          <h2 id="final-heading">{t("title")}</h2>
          <p>{t("description")}</p>
        </div>
        <a className={buttonVariants({ variant: "yellow" })} href="#register">
          {t("cta")}
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

export async function Footer({
  locale,
  wave = false,
}: {
  locale: Locale;
  wave?: boolean;
}) {
  const t = await getTranslations("footer");
  return (
    <footer className={wave ? "site-footer site-footer-wave" : "site-footer"}>
      {wave && (
        <svg
          className="footer-wave"
          viewBox="0 0 1440 92"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className="footer-wave-accent"
            d="M0 35C132 38 231 77 395 77C602 77 747 56 928 31C1125 3 1310 4 1440 25V92H0Z"
          />
          <path
            className="footer-wave-fill"
            d="M0 50C147 37 219 83 395 83C603 83 743 62 933 35C1131 8 1303 9 1440 32V92H0Z"
          />
        </svg>
      )}
      <svg
        className="skyline"
        viewBox="0 0 1440 160"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0 160V130h34v-26h38v13h29v-40h14v-9h12v9h17v28h38v-9h39v23h19v-53h19v-13h13v13h21v45h33v-20h35v35h22v-75h10V21h3v30h19v18h22v42h33v-46h42v46h28v10h23v-16h18V71h10v-9h14v9h10v34h18V70q27-44 54 0v35h20V71h13v-9h13v9h12v50h33v-22h38v12h18V61h32v-8h27v65h30v-24h40v24h21V58h14V39h3v19h25v56h29V70h43v31h39v-17h36v38h23v-32h35v11h39V68h16V50h4v18h18v46h46V94h43v66Z"
        />
      </svg>
      <div className="wrap footer-inner">
        <div className="footer-main">
          <a href={`/${locale}`} className="footer-brand" data-reveal>
            <Logo />
            <span>{t("motto")}</span>
          </a>
          <p className={`coming ${script.variable}`} data-reveal>
            <span>{t("comingLead")}</span> <span>{t("comingAccent")}</span>
            <svg
              viewBox="0 0 260 16"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M2 13Q115 -4 258 5" />
            </svg>
          </p>
        </div>
        <div className="footer-bottom" data-reveal>
          <p>{t("disclaimer")}</p>
          <a href={`/${locale}/privacy`}>{t("privacy")}</a>
        </div>
      </div>
    </footer>
  );
}
