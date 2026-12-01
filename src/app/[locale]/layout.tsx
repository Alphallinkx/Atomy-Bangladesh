import "../../styles/globals.css";

import type { Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { WhatsAppChat } from "@/components/ui/WhatsappChat";
import { routing } from "@/i18n/routing";

const jakarta = localFont({
  src: "../../styles/fonts/plus-jakarta-sans.woff2",
  variable: "--font-jakarta",
  weight: "400 800",
  display: "swap",
});
const bangla = localFont({
  src: [
    { path: "../../styles/fonts/hind-siliguri-400.woff2", weight: "400" },
    { path: "../../styles/fonts/hind-siliguri-700.woff2", weight: "700" },
  ],
  variable: "--font-bangla",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = { themeColor: "#f1f8ff" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  if (process.env.NODE_ENV === "production") await connection();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html
      lang={locale}
      data-type="product"
      data-motion="quiet"
      suppressHydrationWarning
      className={`${jakarta.variable} ${bangla.variable}`}
    >
      <body>
        {children}
        <WhatsAppChat />
      </body>
    </html>
  );
}
