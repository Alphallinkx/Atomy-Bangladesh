import { randomBytes } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";

import { adminPath } from "@/config/site";
import { routing } from "@/i18n/routing";

const intl = createMiddleware(routing);
const probe =
  /(?:^|\/)(?:wp-admin|wp-login\.php|xmlrpc\.php|phpmyadmin|\.env(?:\.[^/]+)?|\.git|package\.json|next\.config\.(?:ts|js|mjs))(?:\/|$)|\.php(?:\/|$)/i;

export default function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (
    path.length > 2048 ||
    probe.test(path) ||
    path === "/admin" ||
    path.startsWith("/admin/")
  )
    return new NextResponse(null, { status: 404 });
  if (
    path === adminPath ||
    path.startsWith(`${adminPath}/`) ||
    /^\/api(?:\/|$)/.test(path) ||
    path.includes(".")
  )
    return NextResponse.next();
  if (process.env.NODE_ENV === "development") return intl(request);

  const nonce = randomBytes(18).toString("base64");
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com https://connect.facebook.net https://www.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://www.facebook.com https://www.googletagmanager.com https://www.google-analytics.com",
    "font-src 'self'",
    "connect-src 'self' https://challenges.cloudflare.com https://www.facebook.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com",
    "frame-src https://challenges.cloudflare.com https://www.youtube.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(process.env.SITE_URL?.startsWith("https://")
      ? ["upgrade-insecure-requests"]
      : []),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const response = intl(new NextRequest(request, { headers }));
  response.headers.set("Cache-Control", "private, no-store");
  if (/^[0-9]+-[0-9]+$/.test(process.env.ATOMY_RELEASE_ID ?? "")) {
    response.headers.set("X-Atomy-Release", process.env.ATOMY_RELEASE_ID!);
  }
  response.headers.set(
    process.env.CSP_MODE === "report-only"
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy",
    csp,
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|_vercel).*)"],
};
