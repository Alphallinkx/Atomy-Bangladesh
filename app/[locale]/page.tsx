import { ArrowUpRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Header } from "@/components/sections/header";
import { Hero } from "@/components/sections/hero";
import { Benefits } from "@/components/sections/benefits";
import { BrandBand } from "@/components/sections/brand-band";
import { Faq, getFaq } from "@/components/sections/faq";
import { FinalCta, Footer } from "@/components/sections/footer";
import { MotionLayer } from "@/components/sections/motion-layer";
import { Intro } from "@/components/sections/intro";
import { buttonVariants } from "@/components/ui/button";
import { Registration } from "@/components/form/registration";
import { pageMetadata } from "@/lib/page-metadata";
import { getPublicCms, mediaUrl } from "@/lib/cms-store";
import { site } from "@/config/site";
import { locales } from "@/i18n/routing";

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
