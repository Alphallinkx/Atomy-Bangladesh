import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { site } from "@/config/site";
import { locales } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  return pageMetadata(locale, "privacy");
}

export default async function Privacy({
  params,
}: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  return (
    <>
      <Header locale={locale} path="/privacy" />
      <main id="main" className="wrap privacy-page">
        <a href={`/${locale}#register`}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t("back")}
        </a>
        <h1>{t("title")}</h1>
        {(["collection", "use", "tracking", "contact"] as const).map(
          (section) => (
            <section key={section}>
              <h2>{t(`${section}Title`)}</h2>
              <p>{t(section)}</p>
            </section>
          ),
        )}
        <section>
          <h2>{t("spamTitle")}</h2>
          <p>
            {t("spam")}{" "}
            <a
              className="privacy-inline"
              href="https://www.cloudflare.com/turnstile-privacy-policy/"
            >
              {t("spamLink")}
            </a>
          </p>
        </section>
        {site.contact && <a href={`mailto:${site.contact}`}>{t("email")}</a>}
      </main>
      <Footer locale={locale} />
    </>
  );
}
