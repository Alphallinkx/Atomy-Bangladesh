import { getLocale } from "next-intl/server";

import { statusPages } from "@/content/status-pages";

export default async function NotFound() {
  const locale = (await getLocale()) === "bn" ? "bn" : "en";
  const copy = statusPages[locale];
  return (
    <main className="wrap privacy-page">
      <a href={`/${locale}`}>{copy.home}</a>
      <h1>{copy.notFound}</h1>
    </main>
  );
}
