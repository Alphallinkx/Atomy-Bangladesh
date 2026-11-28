export const interests = ["product", "business", "both"] as const;
export const fieldNames = [
  "name",
  "mobile",
  "whatsapp",
  "email",
  "city",
  "cityOther",
  "country",
  "interest",
  "language",
  "consent",
] as const;
export type FieldName = (typeof fieldNames)[number];

export function asciiDigits(value: string) {
  return value.replace(/[০-৯]/g, (digit) =>
    String(digit.charCodeAt(0) - 0x09e6),
  );
}

export function normalizePhone(value: string) {
  const digits = asciiDigits(value)
    .trim()
    .replace(/[\s().-]/g, "")
    .replace(/^(?:\+880|00880|880)/, "")
    .replace(/^0/, "");
  return /^1[3-9]\d{8}$/.test(digits) ? `+880${digits}` : null;
}

export const campaignFields = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "utm_source_platform",
  "utm_creative_format",
  "utm_marketing_tactic",
  "fbclid",
] as const;
