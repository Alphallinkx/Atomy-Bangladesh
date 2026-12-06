import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";

import { validateRuntimeEnvironment } from "./src/lib/server/env";

const config: NextConfig = {
  ...(process.env.VERCEL === "1" ? {} : { output: "standalone" }),
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  reactStrictMode: true,
  experimental: {
    serverActions: { bodySizeLimit: "64kb" },
    turbopackFileSystemCacheForBuild: process.env.VERCEL === "1",
  },
  logging: { serverFunctions: false },
  devIndicators: false,
  agentRules: false,
  turbopack: { root: process.cwd() },
  images: {
    unoptimized: process.env.ATOMY_STELLAR_BUILD === "1",
    formats: ["image/avif", "image/webp"],
    localPatterns: [
      { pathname: "/_next/static/media/**", search: "" },
      { pathname: "/images/**", search: "" },
      { pathname: "/whatsapp-mark.svg", search: "" },
    ],
    remotePatterns: [],
    dangerouslyAllowSVG: false,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          ...(process.env.NODE_ENV === "production"
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};

export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_SERVER) validateRuntimeEnvironment();
  return createNextIntlPlugin("./src/i18n/request.ts")(config);
}
