import { zodResolver } from "@hookform/resolvers/zod";

import { registrationSchema } from "@/features/registration/registration-schema";

export const resolver = zodResolver(registrationSchema, undefined, {
  raw: true,
});
