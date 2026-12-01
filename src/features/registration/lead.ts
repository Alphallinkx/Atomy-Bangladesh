import type {
  RegistrationValues,
  Tracking,
} from "@/features/registration/registration-schema";

export type Lead = {
  id: string;
  values: RegistrationValues;
  metadata: Tracking;
  city: string;
  country: string;
  device: "Mobile" | "Tablet" | "Desktop" | "Unknown";
  registeredAt: string;
};

export const interestLabels = {
  product: "Product",
  business: "Business",
  both: "Both",
} as const;
export const languageLabels = { en: "English", bn: "Bangla" } as const;
