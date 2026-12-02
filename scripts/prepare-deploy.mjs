import { cp, rm } from "node:fs/promises";

if (process.env.VERCEL !== "1") {
  const standalone = new URL("../.next/standalone/", import.meta.url);
  await Promise.all([
    cp(new URL("../public/", import.meta.url), new URL("public/", standalone), {
      recursive: true,
    }),
    cp(
      new URL("../.next/static/", import.meta.url),
      new URL(".next/static/", standalone),
      { recursive: true },
    ),
    rm(new URL(".env", standalone), { force: true }),
    rm(new URL(".env.production", standalone), { force: true }),
  ]);
}
