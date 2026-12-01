import "server-only";

import { createHash, createHmac } from "node:crypto";
import { isIP } from "node:net";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { site } from "@/config/site";
import { emailSettings } from "@/lib/server/email-settings";

export function developmentPreview() {
  return (
    process.env.NODE_ENV === "development" && process.env.DEV_PREVIEW === "1"
  );
}

export function servicesReady() {
  return Boolean(
    process.env.DATABASE_URL &&
    emailSettings() &&
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
    process.env.TURNSTILE_SECRET_KEY &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN &&
    process.env.RATE_LIMIT_SALT,
  );
}

export function requestIp(headers: Headers) {
  const name =
    process.env.VERCEL === "1"
      ? "x-vercel-forwarded-for"
      : process.env.TRUSTED_PROXY_HEADER === "x-real-ip"
        ? "x-real-ip"
        : "";
  const ip = name ? headers.get(name)?.trim() : "";
  return ip && isIP(ip) !== 0 ? ip : "";
}

const policies = { registration: 5, admin: 120, media: 240, cron: 20 } as const;
type Scope = keyof typeof policies;
const clients = new Map<Scope, Ratelimit>();
const local = new Map<Scope, { count: number; expires: number }>();

export async function scopedLimit(scope: Scope, ip: string) {
  const { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, RATE_LIMIT_SALT } =
    process.env;
  if (
    !UPSTASH_REDIS_REST_URL ||
    !UPSTASH_REDIS_REST_TOKEN ||
    !RATE_LIMIT_SALT
  ) {
    if (process.env.VERCEL === "1" || site.url.protocol === "https:")
      throw new Error("Rate limit service is not configured");
    const now = Date.now();
    const record = local.get(scope);
    if (!record || record.expires <= now) {
      local.set(scope, { count: 1, expires: now + 600000 });
      return true;
    }
    return ++record.count <= policies[scope];
  }
  let limiter = clients.get(scope);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: new Redis({
        url: UPSTASH_REDIS_REST_URL,
        token: UPSTASH_REDIS_REST_TOKEN,
      }),
      limiter: Ratelimit.slidingWindow(policies[scope], "10 m"),
      prefix: `atomy:${scope}`,
      timeout: 2500,
    });
    clients.set(scope, limiter);
  }
  const id = createHmac("sha256", RATE_LIMIT_SALT)
    .update(ip || "unavailable")
    .digest("hex");
  const result = await limiter.limit(id);
  if (result.reason === "timeout")
    throw new Error("Rate limit service timed out");
  return result.success;
}

export const rateAllowed = (ip: string) => scopedLimit("registration", ip);

export async function verifyChallenge(token: string, ip: string) {
  if (!token) return false;
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY!,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!response.ok) throw new Error("Turnstile request failed");
  const result: { success?: boolean; action?: string; hostname?: string } =
    await response.json();
  const configured = (process.env.TURNSTILE_HOSTNAMES || site.url.hostname)
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return (
    result.success === true &&
    result.action === "lead_registration" &&
    !!result.hostname &&
    configured.includes(result.hostname.toLowerCase())
  );
}

export function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
