import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { localeUrl, site } from "@/config/site";
import { statusPages } from "@/content/status-pages";
import { locales } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/terms">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  const copy = statusPages[locale];
  return {
    metadataBase: site.url,
    title: copy.terms,
    description: copy.termsPlaceholder,
    robots: { index: false },
    alternates: { canonical: localeUrl(locale, "/terms") },
  };
}

export default async function TermsPage({
  params,
}: PageProps<"/[locale]/terms">) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);
  const copy = statusPages[locale];
  return (
    <>
      <Header locale={locale} path="/terms" />
      <main id="main" className="wrap privacy-page">
        <a href={`/${locale}`}>{copy.home}</a>
        <h1>{copy.terms}</h1>
        <p>{copy.termsPlaceholder}</p>
      </main>
      <Footer locale={locale} />
    </>
  );
}
