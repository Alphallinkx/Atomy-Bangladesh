import { timingSafeEqual } from "node:crypto";

import { processDeliveries } from "@/lib/server/delivery";
import {
  pruneExpiredRateLimits,
  requestIp,
  scopedLimit,
} from "@/lib/server/services";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response(null, { status: 404 });
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return new Response(null, { status: 401 });
  }
  try {
    if (!(await scopedLimit("cron", requestIp(request.headers))))
      return new Response(null, {
        status: 429,
        headers: { "Cache-Control": "no-store", "Retry-After": "600" },
      });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  await pruneExpiredRateLimits().catch(() =>
    console.error("Rate limit cleanup failed"),
  );
  try {
    return Response.json(await processDeliveries(null, 40), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
