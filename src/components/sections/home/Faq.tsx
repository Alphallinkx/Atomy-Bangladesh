import { getTranslations } from "next-intl/server";

import { faqKeys, launchTime, site } from "@/config/site";
import type { Locale } from "@/i18n/routing";

export async function getFaq(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "faq" });
  const launch = launchTime();
  return faqKeys.map((key) => ({
    question: t(`${key}.question`),
    answer:
      key === "launch" && launch
        ? t("launch.scheduled", {
            date: new Intl.DateTimeFormat(locale, {
              dateStyle: "long",
              timeStyle: "short",
              timeZone: site.timezone,
            }).format(launch),
          })
        : t(`${key}.answer`),
  }));
}

export async function Faq({
  items,
}: {
  items: Awaited<ReturnType<typeof getFaq>>;
}) {
  const t = await getTranslations("faq");
  return (
    <section className="faq" aria-labelledby="faq-heading">
      <div className="wrap faq-grid">
        <div className="faq-intro" data-reveal>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h2 id="faq-heading">
            <span>{t("titleLead")}</span> <span>{t("titleAccent")}</span>
          </h2>
        </div>
        <div className="faq-list" data-reveal>
          {items.map(({ question, answer }) => (
            <details
              className="faq-item"
              key={question}
              name="launch-faq"
              data-reveal-item
            >
              <summary>
                {question}
                <span className="faq-icon" aria-hidden="true" />
              </summary>
              <div className="faq-answer">
                <p>{answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
