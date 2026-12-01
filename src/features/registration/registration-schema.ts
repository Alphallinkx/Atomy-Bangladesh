import { z } from "zod/mini";

import { countryExists, districtExists } from "@/config/locations";
import {
  campaignFields,
  type FieldName,
  interests,
  normalizePhone,
} from "@/features/registration/registration-fields";
import { locales } from "@/i18n/locales";

function clean(value: string) {
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();
}

const phone = z.pipe(
  z.string().check(
    z.maxLength(40),
    z.refine((value) => normalizePhone(value) !== null),
  ),
  z.transform((value) => normalizePhone(value)!),
);
const email = z.email();
const cleanString = (max: number) =>
  z.pipe(z.string().check(z.maxLength(max)), z.transform(clean));
const plainText = (max: number) =>
  z.pipe(
    z.string().check(
      z.maxLength(max),
      z.refine((value) => !/[<>]/.test(value)),
    ),
    z.transform(clean),
  );
const optionalEmail = z.pipe(
  z.string().check(
    z.maxLength(254),
    z.refine((value) => !/[\r\n]/.test(value)),
  ),
  z.transform(clean),
);

const registrationFields = z
  .object({
    name: plainText(100).check(z.minLength(2)),
    mobile: phone,
    email: optionalEmail.check(
      z.refine((value) => !value || email.safeParse(value).success),
    ),
    city: z.string().check(
      z.maxLength(64),
      z.refine((value) => value === "other" || districtExists(value)),
    ),
    cityOther: plainText(100),
    country: z.string().check(z.length(2), z.refine(countryExists)),
    interest: z.enum(interests),
    language: z.enum(locales),
    consent: z.boolean().check(z.refine(Boolean)),
    analytics: z.boolean(),
  })
  .check(
    z.superRefine((value, context) => {
      if (value.city === "other" && value.cityOther.length < 2) {
        context.addIssue({
          code: "custom",
          path: ["cityOther"],
          message: "cityOther",
        });
      }
    }),
  );

export const registrationSchema = z.pipe(
  registrationFields,
  z.transform((value) => ({
    ...value,
    cityOther: value.city === "other" ? value.cityOther : "",
    whatsapp: value.mobile,
    sameAsMobile: true,
  })),
);

const shortText = cleanString(450);
const url = z.pipe(
  z.string().check(z.maxLength(2000)),
  z.transform((value) => {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        return "";
      parsed.username = "";
      parsed.password = "";
      parsed.hash = "";
      parsed.search = "";
      return parsed.toString();
    } catch {
      return "";
    }
  }),
);
const campaign = z.partialRecord(z.enum(campaignFields), shortText);
export const submissionSchema = z.object({
  values: registrationSchema,
  metadata: z.object({
    campaign,
    referrer: url,
    landingUrl: url,
    locale: z.enum(locales),
  }),
  challenge: z.string().check(z.maxLength(2048)),
  website: z.string().check(z.maxLength(200)),
  eventId: z.uuid(),
});

export type RawValues = z.input<typeof registrationSchema>;
export type RegistrationValues = z.output<typeof registrationSchema>;
export type Tracking = z.output<typeof submissionSchema>["metadata"];
export type SubmitResult =
  | { status: "success"; eventId: string; isNew: boolean }
  | { status: "invalid"; fields: FieldName[] }
  | { status: "duplicate" | "limited" | "verification" | "error" };
