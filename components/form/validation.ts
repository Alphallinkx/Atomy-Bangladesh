import { zodResolver } from "@hookform/resolvers/zod";
import { registrationSchema } from "@/lib/registration-schema";

export const resolver = zodResolver(registrationSchema, undefined, {
  raw: true,
});
