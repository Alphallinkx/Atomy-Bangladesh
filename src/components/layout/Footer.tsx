import { ArrowUpRight, Mail } from "lucide-react";
import localFont from "next/font/local";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { campaignSocials } from "@/config/campaign-media";
import { site } from "@/config/site";
import type { Locale } from "@/i18n/routing";
import { getPublicImages } from "@/lib/server/cms-store";

const script = localFont({
  src: "../../styles/fonts/dancing-script-600.woff2",
  weight: "600",
  display: "swap",
  preload: false,
  variable: "--font-footer-script",
});
const supportEmail = "support@atomydiamonds.com";

const socialLinks = [
  {
    name: "Instagram",
    href: campaignSocials.instagram,
    icon: (
      <>
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="12"
          cy="12"
          r="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="17.5" cy="6.7" r="1.2" />
      </>
    ),
  },
  {
    name: "Facebook",
    href: campaignSocials.facebook,
    icon: (
      <path d="M13.6 22v-9h3l.45-3.5H13.6V7.3c0-1 .27-1.7 1.75-1.7h1.87V2.47a25 25 0 0 0-2.73-.14c-2.7 0-4.55 1.64-4.55 4.65V9.5H6.9V13h3.04v9z" />
    ),
  },
  {
    name: "YouTube",
    href: campaignSocials.youtube,
    icon: (
      <path
        fillRule="evenodd"
        d="M22.4 7a2.8 2.8 0 0 0-2-2C18.6 4.5 12 4.5 12 4.5S5.4 4.5 3.6 5a2.8 2.8 0 0 0-2 2C1.1 8.8 1.1 12 1.1 12s0 3.2.5 5a2.8 2.8 0 0 0 2 2c1.8.5 8.4.5 8.4.5s6.6 0 8.4-.5a2.8 2.8 0 0 0 2-2c.5-1.8.5-5 .5-5s0-3.2-.5-5ZM9.8 15.5l5.7-3.5-5.7-3.5v7Z"
      />
    ),
  },
];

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
  const { logo, footerLogo } = await getPublicImages();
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
            <Logo image={footerLogo ?? logo} />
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
          <div className="footer-details">
            <p>{t("disclaimer")}</p>
            <a className="footer-support" href={`mailto:${supportEmail}`}>
              <Mail size={15} aria-hidden="true" />
              {supportEmail}
            </a>
            <p>
              © {new Date().getFullYear()} {site.name}. {t("developedBy")}{" "}
              <a href="https://alphalinkx.com">Alphalinkx</a>
            </p>
          </div>
          <div className="footer-links">
            <a href={`/${locale}/privacy`}>{t("privacy")}</a>
            {socialLinks.map(({ name, icon, href }) => (
              <a
                key={name}
                className="social-link"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name}
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  {icon}
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
