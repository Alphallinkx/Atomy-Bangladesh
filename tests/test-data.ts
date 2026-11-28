import { countryOptions } from "../config/locations";
import type { RawValues } from "../lib/registration-schema";

export const countries = countryOptions("en");

export function fakeInput(values: Partial<RawValues> = {}) {
  return {
    values: {
      name: "Ayesha Rahman",
      mobile: "01712345678",
      whatsapp: "01712345678",
      email: "",
      city: "dhaka",
      cityOther: "",
      country: "BD",
      interest: "both",
      language: "en",
      consent: true,
      analytics: false,
      sameAsMobile: false,
      ...values,
    },
    metadata: {
      campaign: { utm_source: "facebook" },
      landingUrl: "https://example.com/en",
      referrer: "",
      locale: "en",
    },
    challenge: "",
    website: "",
    eventId: "d08fc8bb-221c-4ab7-a4a3-da600de85cb4",
  };
}
