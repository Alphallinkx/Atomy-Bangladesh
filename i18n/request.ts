import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { cmsMessages } from "@/lib/cms-store";
import { routing } from "./routing";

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
