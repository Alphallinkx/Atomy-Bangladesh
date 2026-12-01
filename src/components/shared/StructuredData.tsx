import { headers } from "next/headers";

import { site } from "@/config/site";
import type { Locale } from "@/i18n/routing";
import { getPublicCms, mediaUrl } from "@/lib/server/cms-store";

export async function StructuredData({
  locale,
  faq,
}: {
  locale: Locale;
  faq: { question: string; answer: string }[];
}) {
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
    <script
      nonce={(await headers()).get("x-nonce") ?? undefined}
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
