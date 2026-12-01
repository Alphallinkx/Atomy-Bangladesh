import dynamic from "next/dynamic";
import { getTranslations } from "next-intl/server";

import { BrandPillarIcon } from "@/components/ui/BrandPillarIcon";

const Globe = dynamic(() =>
  import("@/components/sections/home/Globe").then((module) => module.Globe),
);

export async function BrandBand() {
  const t = await getTranslations("brand");
  const pillars: string[] = t.raw("pillars");
  return (
    <section className="brand-band" aria-labelledby="brand-heading">
      <div className="wrap brand-grid" data-reveal>
        <Globe />
        <div className="brand-copy" data-reveal-item>
          <h2 id="brand-heading">
            <span>{t("titleLead")}</span> <span>{t("titleAccent")}</span>
          </h2>
          <p>{t("intro")}</p>
        </div>
        <ul className="pillars">
          {pillars.map((label, index) => {
            return (
              <li key={label} data-reveal-item>
                <span>
                  <BrandPillarIcon index={index} />
                </span>
                {label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
