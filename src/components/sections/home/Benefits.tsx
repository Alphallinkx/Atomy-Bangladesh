import wellness from "@public/images/atomy-health-products.jpg";
import personalCare from "@public/images/atomy-personal-care.jpg";
import business from "@public/images/business.webp";
import community from "@public/images/community.webp";
import {
  ArrowUpRight,
  Droplets,
  Globe2,
  HeartPulse,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { campaignSocials } from "@/config/campaign-media";
import { benefitKeys } from "@/config/site";
import { getPublicImages, mediaUrl } from "@/lib/server/cms-store";

const images = { personalCare, wellness, business, community };
const icons = {
  personalCare: Droplets,
  wellness: HeartPulse,
  business: UsersRound,
  community: Globe2,
};

export async function Benefits() {
  const t = await getTranslations("benefits");
  const assigned = await getPublicImages();
  return (
    <section className="benefits" aria-labelledby="benefits-heading">
      <div data-reveal>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h2 id="benefits-heading">{t("title")}</h2>
        <p className="benefits-intro">{t("intro")}</p>
      </div>
      <div className="benefit-grid" data-reveal>
        {benefitKeys.map((key) => {
          const Icon = icons[key];
          const image = assigned[key];
          return (
            <a
              className="benefit-card"
              key={key}
              href={
                key === "community"
                  ? campaignSocials.facebook
                  : campaignSocials.youtube
              }
              target="_blank"
              rel="noopener noreferrer"
              data-reveal-item
            >
              <div
                className="benefit-image"
                data-contained={
                  key === "personalCare" && !image ? true : undefined
                }
              >
                <Image
                  src={image ? mediaUrl(image.id) : images[key]}
                  alt={image ? image.alt : t(`${key}.imageAlt`)}
                  fill
                  placeholder={image ? "empty" : "blur"}
                  unoptimized={!!image}
                  sizes="(max-width: 1050px) 45vw, 365px"
                />
              </div>
              <div className="benefit-copy">
                <span className="benefit-icon">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h3>{t(`${key}.title`)}</h3>
                <ArrowUpRight
                  className="benefit-link-icon"
                  size={16}
                  aria-hidden="true"
                />
                <p>{t(`${key}.description`)}</p>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
