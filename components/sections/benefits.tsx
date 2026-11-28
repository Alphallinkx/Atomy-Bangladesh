import Image from "next/image";
import { Globe2, HeartPulse, Sparkles, UsersRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { benefitKeys } from "@/config/site";
import quality from "@/public/images/quality.webp";
import wellness from "@/public/images/wellness.webp";
import business from "@/public/images/business.webp";
import community from "@/public/images/community.webp";

const images = { quality, wellness, business, community };
const icons = {
  quality: Sparkles,
  wellness: HeartPulse,
  business: UsersRound,
  community: Globe2,
};

export async function Benefits() {
  const t = await getTranslations("benefits");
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
          return (
            <article className="benefit-card" key={key} data-reveal-item>
              <div className={`benefit-image benefit-${key}`}>
                <Image
                  src={images[key]}
                  alt=""
                  fill
                  placeholder="blur"
                  sizes="(max-width: 460px) 45vw, (max-width: 920px) 46vw, 340px"
                />
              </div>
              <div className="benefit-copy">
                <span className="benefit-icon">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h3>{t(`${key}.title`)}</h3>
                <p>{t(`${key}.description`)}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
