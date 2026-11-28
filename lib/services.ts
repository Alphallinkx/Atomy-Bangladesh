import "server-only";
import { createHash, createHmac } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { site } from "@/config/site";

export function developmentPreview() {
  return (
    process.env.NODE_ENV === "development" && process.env.DEV_PREVIEW === "1"
  );
}

export function servicesReady() {
  return Boolean(
    process.env.DATABASE_URL &&
    process.env.RESEND_API_KEY &&
    process.env.ADMIN_EMAIL &&
    process.env.FROM_EMAIL &&
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
    process.env.TURNSTILE_SECRET_KEY &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN &&
    process.env.RATE_LIMIT_SALT,
  );
}

export function requestIp(headers: Headers) {
  const forwarded = process.env.VERCEL
    ? (headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip"))
    : (headers.get("x-forwarded-for") ?? headers.get("x-real-ip"));
  return forwarded?.split(",")[0]?.trim().slice(0, 64) ?? "";
}

let limiter: Ratelimit | undefined;
export async function rateAllowed(ip: string) {
  limiter ??= new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    prefix: "atomy:registration",
  });
  const id = createHmac("sha256", process.env.RATE_LIMIT_SALT!)
    .update(ip || "unavailable")
    .digest("hex");
  const result = await limiter.limit(id);
  if (result.reason === "timeout")
    throw new Error("Rate limit service timed out");
  return result.success;
}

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
