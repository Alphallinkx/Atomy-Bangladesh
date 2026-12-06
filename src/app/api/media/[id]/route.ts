import { isId, mediaResponse } from "@/lib/server/cms-store";
import { requestIp, scopedLimit } from "@/lib/server/services";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isId(id) || !process.env.DATABASE_URL)
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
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
  return mediaResponse(id);
}
