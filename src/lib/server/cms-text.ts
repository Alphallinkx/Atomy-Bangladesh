import "server-only";

import type { Locale } from "@/i18n/locales";
import { db } from "@/lib/server/database";

export async function loadCmsText(locale: Locale) {
  const rows =
    await db()`SELECT field, value FROM content_translations WHERE locale = ${locale}`;
  return Object.fromEntries(rows.map(({ field, value }) => [field, value]));
}
