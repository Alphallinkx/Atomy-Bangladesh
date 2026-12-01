import memorial from "@public/images/memorial.webp";
import { ArrowUpRight, Check } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { AboutVideo } from "@/components/sections/home/AboutVideo";
import { Countdown } from "@/components/sections/home/Countdown";
import { buttonVariants } from "@/components/ui/Button";
import { Flag } from "@/components/ui/Flag";
import { launchTime } from "@/config/site";
import type { Locale } from "@/i18n/routing";
import { getPublicImages, mediaUrl } from "@/lib/server/cms-store";

export async function Hero({ locale }: { locale: Locale }) {
  const t = await getTranslations("hero");
  const launch = launchTime();
  const { hero } = await getPublicImages();
  return (
    <section className="hero" aria-labelledby="hero-heading" data-enter>
      <figure className="hero-figure" data-hero-photo>
        <div className="hero-photo">
          <div className="hero-photo-inner" data-parallax>
            <Image
              src={hero ? mediaUrl(hero.id) : memorial}
              alt={hero?.alt || t("imageAlt")}
              fill
              fetchPriority="high"
              loading="eager"
              placeholder={hero ? "empty" : "blur"}
              unoptimized={!!hero}
              sizes="(max-width: 760px) 100vw, 76vw"
            />
          </div>
        </div>
      </figure>
      <svg
        className="hero-ribbon"
        viewBox="0 0 1440 146"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hero-ribbon-blue" x1="0" x2="1" y1="1" y2="0">
            <stop stopColor="#087bb8" />
            <stop offset="1" stopColor="#09a7e5" />
          </linearGradient>
        </defs>
        <path
          d="M-50 132C207 143 448 139 665 120C961 95 1157 53 1295 -8H1455C1272 79 1039 109 670 130C431 144 191 148 -50 146Z"
          fill="url(#hero-ribbon-blue)"
        />
      </svg>
      <div className="hero-footwash" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <div className="hero-eyebrow" data-hero-step>
            <Flag />
            {t("eyebrow")}
          </div>
          <h1 id="hero-heading" aria-label={`${t("lead")} ${t("country")}`}>
            <span className="headline-line" data-headline>
              {t("lead")}
            </span>
            <span className="headline-country" data-headline>
              {t("country")}
            </span>
          </h1>
          <span className="hero-swoosh" aria-hidden="true">
            <svg viewBox="0 0 392 20" fill="none" preserveAspectRatio="none">
              <path
                d="M3 16C98 3 216 -4 388 9C248 4 120 10 5 19Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <p className="hero-subhead" data-hero-step>
            {t("subhead")}
          </p>
          <p className="hero-description" data-hero-step>
            {t("description")}
          </p>
          <ul className="hero-checks">
            {t.raw("checklist").map((item: string) => (
              <li key={item} data-hero-step>
                <span>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="hero-cta" data-hero-step>
            <a
              href="#register"
              className={buttonVariants({ variant: "yellow" })}
            >
              {t("cta")}
              <span className="free-stamp">{t("free")}</span>
              <ArrowUpRight size={20} aria-hidden="true" />
            </a>
            <AboutVideo
              label={t("about")}
              closeLabel={t("closeVideo")}
              watchLabel={t("watchVideo")}
            />
          </div>
          {launch && (
            <Countdown
              target={launch}
              locale={locale}
              label={t("countdown")}
              units={t.raw("units")}
            />
          )}
        </div>
      </div>
    </section>
  );
}
