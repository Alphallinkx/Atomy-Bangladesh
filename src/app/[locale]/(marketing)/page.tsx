import { ArrowUpRight } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Intro } from "@/components/animations/Intro";
import { MotionLayer } from "@/components/animations/MotionLayer";
import { FinalCta, Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Benefits } from "@/components/sections/home/Benefits";
import { BrandBand } from "@/components/sections/home/BrandBand";
import { Faq, getFaq } from "@/components/sections/home/Faq";
import { Hero } from "@/components/sections/home/Hero";
import { buttonVariants } from "@/components/ui/Button";
import { site } from "@/config/site";
import { Registration } from "@/features/registration/Registration";
import { locales } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getPublicCms, mediaUrl } from "@/lib/server/cms-store";

export async function generateMetadata({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  return pageMetadata(locale, "home");
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);
  const [faq, t] = await Promise.all([getFaq(locale), getTranslations("nav")]);
  const { logo } = (await getPublicCms(locale)).images;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: site.name,
        url: site.url.toString(),
        logo: new URL(
          logo ? mediaUrl(logo.id) : "/icon.svg",
          site.url,
        ).toString(),
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };
  return (
    <>
      <script
        nonce={(await headers()).get("x-nonce") ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Intro />
      <Header locale={locale} />
      <div className="scroll-progress" aria-hidden="true" />
      <main id="main">
        <Hero locale={locale} />
        <section
          className="interest-area"
          aria-labelledby="registration-heading"
        >
          <div className="wrap interest-grid">
            <Registration locale={locale} />
            <Benefits />
          </div>
        </section>
        <div className="launch-details">
          <Faq items={faq} />
          <FinalCta />
        </div>
        <BrandBand />
      </main>
      <Footer locale={locale} wave />
      <div className="mobile-register">
        <a href="#register" className={buttonVariants()}>
          {t("register")}
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      </div>
      <MotionLayer />
    </>
  );
}
