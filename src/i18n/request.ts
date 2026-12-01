import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { cmsMessages } from "@/lib/server/cms-store";

export default getRequestConfig(async ({ requestLocale }) => {
  const candidate = await requestLocale;
  const locale = hasLocale(routing.locales, candidate)
    ? candidate
    : routing.defaultLocale;
  return {
    locale,
    messages: await cmsMessages(locale),
    timeZone: "Asia/Dhaka",
  };
});
