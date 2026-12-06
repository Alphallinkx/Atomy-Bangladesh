import "server-only";

import { randomUUID } from "node:crypto";

import { connection } from "next/server";
import { cache } from "react";

import {
  applyContent,
  type SeoPage,
  type SeoSettings,
} from "@/content/cms-model";
import type { Locale } from "@/i18n/locales";
import { db } from "@/lib/server/lead-store";

export type MediaItem = {
  id: string;
  filename: string;
  alt: string;
  width: number;
  height: number;
};
type ImageAssignment = Record<string, MediaItem>;
type SeoRecord = { settings: SeoSettings; image: MediaItem | null };
type CmsData = {
  text: Record<string, string>;
  images: ImageAssignment;
  seo: Partial<Record<SeoPage, SeoRecord>>;
};

export const mediaUrl = (id: string) => `/api/media/${id}`;
export const isId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

const readImageAssignments = cache(async (): Promise<ImageAssignment> => {
  const rows =
    await db()`SELECT slot, m.id, m.filename, m.alt, m.width, m.height FROM content_images c JOIN media_assets m ON m.id = c.media_id`;
  return Object.fromEntries(
    rows.map(({ slot, ...media }) => [slot, media as MediaItem]),
  );
});

export async function loadCms(locale: Locale): Promise<CmsData> {
  const sql = db();
  const [[text = [], seo = []], images] = await Promise.all([
    sql.transaction([
      sql`SELECT field, value FROM content_translations WHERE locale = ${locale}`,
      sql`SELECT page, settings, CASE WHEN m.id IS NULL THEN NULL ELSE jsonb_build_object('id', m.id, 'filename', m.filename, 'alt', m.alt, 'width', m.width, 'height', m.height) END AS image
      FROM seo_pages s LEFT JOIN media_assets m ON m.id = s.image_id WHERE locale = ${locale}`,
    ]),
    readImageAssignments(),
  ]);
  return {
    text: Object.fromEntries(text.map(({ field, value }) => [field, value])),
    images,
    seo: Object.fromEntries(
      seo.map(({ page, settings, image }) => [page, { settings, image }]),
    ),
  };
}

const empty: CmsData = { text: {}, images: {}, seo: {} };
export const getPublicCms = cache(async (locale: Locale) => {
  if (!process.env.DATABASE_URL) return empty;
  await connection();
  try {
    return await loadCms(locale);
  } catch (error) {
    if ((error as { code?: string }).code !== "42P01")
      console.error("CMS data unavailable");
    return empty;
  }
});

export async function cmsMessages(locale: Locale) {
  return applyContent(locale, (await getPublicCms(locale)).text);
}

export const getPublicImages = cache(async (): Promise<ImageAssignment> => {
  if (!process.env.DATABASE_URL) return {};
  await connection();
  try {
    return await readImageAssignments();
  } catch (error) {
    if ((error as { code?: string }).code !== "42P01")
      console.error("CMS images unavailable");
    return {};
  }
});

export async function listMedia() {
  return (await db()`SELECT id, filename, alt, width, height FROM media_assets ORDER BY created_at DESC, id`) as MediaItem[];
}

export async function saveText(
  locale: Locale,
  entries: Record<string, string>,
) {
  const sql = db();
  const values = JSON.stringify(entries);
  await sql.transaction([
    sql`DELETE FROM content_translations WHERE locale = ${locale}
      AND field IN (SELECT key FROM jsonb_each_text(${values}::jsonb) WHERE value = '')`,
    sql`INSERT INTO content_translations (locale, field, value)
      SELECT ${locale}, key, value FROM jsonb_each_text(${values}::jsonb) WHERE value <> ''
      ON CONFLICT (locale, field) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
  ]);
}

export async function saveImages(entries: Record<string, string>) {
  const sql = db();
  const values = JSON.stringify(entries);
  await sql.transaction([
    sql`DELETE FROM content_images WHERE slot IN (SELECT key FROM jsonb_each_text(${values}::jsonb) WHERE value = '')`,
    sql`INSERT INTO content_images (slot, media_id)
      SELECT key, value::uuid FROM jsonb_each_text(${values}::jsonb) WHERE value <> ''
      ON CONFLICT (slot) DO UPDATE SET media_id = EXCLUDED.media_id`,
  ]);
}

export async function saveSeo(
  locale: Locale,
  page: SeoPage,
  settings: SeoSettings,
  imageId: string,
) {
  await db()`INSERT INTO seo_pages (locale, page, settings, image_id)
    VALUES (${locale}, ${page}, ${JSON.stringify(settings)}::jsonb, ${imageId || null}::uuid)
    ON CONFLICT (locale, page) DO UPDATE SET settings = EXCLUDED.settings, image_id = EXCLUDED.image_id, updated_at = now()`;
}

export class MediaInputError extends Error {}

export async function uploadMedia(file: File, alt: string) {
  if (!file.size || file.size > 3_000_000)
    throw new MediaInputError("Choose an image under 3 MB.");
  const { default: sharp } = await import("sharp").catch(() => {
    throw new MediaInputError("Image processing is temporarily unavailable.");
  });
  let image: Buffer;
  let width: number;
  let height: number;
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 25_000_000,
    });
    const { format } = await source.metadata();
    if (!format || !["jpeg", "png", "webp", "heif", "gif"].includes(format))
      throw new Error();
    const result = await source
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        withoutEnlargement: true,
        fit: "inside",
      })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    image = result.data;
    ({ width, height } = result.info);
  } catch {
    throw new MediaInputError(
      "Choose a readable JPG, PNG, WebP, AVIF, or GIF image under 25 megapixels.",
    );
  }
  const id = randomUUID();
  const filename =
    file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 180) || "Image";
  await db()`INSERT INTO media_assets (id, filename, alt, mime_type, width, height, data)
    VALUES (${id}::uuid, ${filename}, ${alt}, 'image/webp', ${width}, ${height}, decode(${image.toString("base64")}, 'base64'))`;
}

export async function updateMedia(id: string, alt: string, filename: string) {
  await db()`UPDATE media_assets SET alt = ${alt}, filename = ${filename} WHERE id = ${id}::uuid`;
}

export async function deleteMedia(id: string) {
  await db()`DELETE FROM media_assets WHERE id = ${id}::uuid`;
}
