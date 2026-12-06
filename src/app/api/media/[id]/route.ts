import { isId } from "@/lib/server/cms-store";
import { db } from "@/lib/server/database";
import { mysqlSettings } from "@/lib/server/database-settings";
import { requestIp, scopedLimit } from "@/lib/server/services";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isId(id) || !mysqlSettings()) return new Response(null, { status: 404 });
  try {
    if (!(await scopedLimit("media", requestIp(request.headers))))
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
  const etag = `"${id}"`;
  const headers = {
    ETag: etag,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
  };
  try {
    const [row] =
      await db()`SELECT data AS contents FROM media_assets WHERE id = ${id}`;
    if (!row) return new Response(null, { status: 404 });
    if (request.headers.get("If-None-Match") === etag)
      return new Response(null, { status: 304, headers });
    return new Response(new Uint8Array(row.contents), { headers });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
