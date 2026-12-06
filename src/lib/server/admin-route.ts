import "server-only";

import { adminPath, site } from "@/config/site";
import {
  contentFields,
  contentGroups,
  imageSlots,
  seoFields,
  type SeoPage,
  seoPages,
  type SeoSettings,
} from "@/content/cms-model";
import {
  interestLabels,
  languageLabels,
  type Lead,
} from "@/features/registration/lead";
import { authorizeAdmin, hosted } from "@/lib/server/admin-auth";
import {
  type AdminTab,
  contentPanel,
  escape,
  hidden,
  mediaPanel,
  panel,
  seoPanel,
  tabs,
} from "@/lib/server/admin-ui";
import {
  deleteMedia,
  isId,
  listMedia,
  loadCms,
  MediaInputError,
  mediaResponse,
  saveImages,
  saveSeo,
  saveText,
  updateMedia,
  uploadMedia,
} from "@/lib/server/cms-store";
import { db, mariaDate, storedJson, usesMariaDb } from "@/lib/server/database";
import { emailGroups } from "@/lib/server/email-content";

const responseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
};
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  dateStyle: "short",
  timeStyle: "short",
});

function csv(value: string, trusted = false) {
  const spreadsheetFormula = /^[\s\uFEFF]*[=+\-@\t\r\n＝＋－＠]/u.test(value);
  const safe = !trusted && spreadsheetFormula ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function date(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().startsWith(value)
    ? value
    : "";
}

async function getLeads(
  interest: string,
  city: string,
  from: string,
  to: string,
  limit: number,
  offset: number,
  cursor?: Pick<Lead, "id" | "registeredAt">,
) {
  const sql = db();
  const cursorDate = cursor ? mariaDate(cursor.registeredAt) : null;
  const rows = usesMariaDb()
    ? await sql`
      SELECT l.payload,
        EXISTS (SELECT 1 FROM lead_deliveries j
          WHERE j.lead_id = l.id AND j.channel = 'admin' AND j.delivered_at IS NOT NULL) AS emailed
      FROM leads l
      WHERE (${interest} = '' OR l.interest = ${interest})
        AND (${city} = '' OR LOCATE(LOWER(${city}), LOWER(l.city)) > 0)
        AND (${from || null} IS NULL
          OR l.created_at >= CONVERT_TZ(CAST(${from || null} AS DATE), '+06:00', '+00:00'))
        AND (${to || null} IS NULL
          OR l.created_at < CONVERT_TZ(DATE_ADD(CAST(${to || null} AS DATE), INTERVAL 1 DAY), '+06:00', '+00:00'))
        AND (${cursorDate} IS NULL OR (l.created_at, l.id) < (${cursorDate}, ${cursor?.id ?? null}))
      ORDER BY l.created_at DESC, l.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    : await sql`
    SELECT l.payload,
      (SELECT delivered_at IS NOT NULL FROM lead_deliveries j WHERE j.lead_id = l.id AND j.channel = 'admin') AS emailed
    FROM leads l
    WHERE (${interest} = '' OR l.payload->'values'->>'interest' = ${interest})
      AND (${city} = '' OR strpos(lower(l.payload->>'city'), lower(${city})) > 0)
      AND (${from || null}::date IS NULL OR l.created_at >= (${from || null}::date::timestamp AT TIME ZONE 'Asia/Dhaka'))
      AND (${to || null}::date IS NULL OR l.created_at < ((${to || null}::date + 1)::timestamp AT TIME ZONE 'Asia/Dhaka'))
      AND (${cursor?.registeredAt ?? null}::timestamptz IS NULL
        OR (l.created_at, l.id) < (${cursor?.registeredAt ?? null}::timestamptz, ${cursor?.id ?? null}::uuid))
    ORDER BY l.created_at DESC, l.id DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows.map((row) => ({
    lead: storedJson<Lead>(row.payload),
    emailed: Boolean(row.emailed),
  }));
}

async function authenticate(request: Request) {
  const status = await authorizeAdmin(request).catch(() => 503);
  if (status === 200) return null;
  return new Response(status === 401 ? "Authentication required." : null, {
    status,
    headers: {
      ...responseHeaders,
      ...(status === 401 && {
        "WWW-Authenticate": 'Basic realm="Atomy Bangladesh", charset="UTF-8"',
      }),
      ...(status === 429 && { "Retry-After": "600" }),
    },
  });
}

const html = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { ...responseHeaders, "Content-Type": "text/html; charset=utf-8" },
  });

const notices = {
  saved: "Saved. Open or refresh the website to see the change.",
  uploaded: "Image uploaded. Select it in Content or the SEO center.",
  deleted: "Image removed from the library.",
  inUse:
    "This image is assigned to the website or a share preview. Unassign it before deleting it.",
} as const;

export async function GET(request: Request) {
  const unauthorized = await authenticate(request);
  if (unauthorized) return unauthorized;
  const query = new URL(request.url).searchParams;
  const asset = query.get("asset");
  if (asset !== null) return mediaResponse(asset, true);
  const requestedTab = query.get("tab") || "";
  const tab: AdminTab = Object.hasOwn(tabs, requestedTab)
    ? (requestedTab as AdminTab)
    : query.has("format") ||
        query.has("interest") ||
        query.has("city") ||
        query.has("view")
      ? "leads"
      : "content";
  const locale = query.get("lang") === "bn" ? "bn" : "en";
  const status = query.get("status") || "";
  const notice = Object.hasOwn(notices, status)
    ? `<div class="notice" role="status">${notices[status as keyof typeof notices]}</div>`
    : "";

  if (tab !== "leads") {
    try {
      if (tab === "media")
        return html(
          panel(
            tab,
            "Media library",
            "Upload and reuse images across the website.",
            mediaPanel(await listMedia()),
            notice,
          ),
        );
      const [cms, media] = await Promise.all([loadCms(locale), listMedia()]);
      if (tab === "seo") {
        const page = member(seoPages, query.get("page"), "home");
        return html(
          panel(
            tab,
            "SEO center",
            "Edit search and social metadata for each page and language.",
            seoPanel(locale, page, cms, media),
            notice,
          ),
        );
      }
      const group = member(contentGroups, query.get("group"), "hero");
      return html(
        panel(
          tab,
          "Website content",
          "Edit the English and Bangla copy and choose the images on the site.",
          contentPanel(locale, group, cms, media),
          notice,
        ),
      );
    } catch {
      return html(
        panel(
          tab,
          tabs[tab],
          "Database unavailable",
          "<section class='card'>Check DATABASE_URL and import the schema for your database before opening this section.</section>",
        ),
        503,
      );
    }
  }

  const candidate = query.get("interest") || "";
  const interest = Object.hasOwn(interestLabels, candidate) ? candidate : "";
  const city = (query.get("city") || "").trim().slice(0, 100);
  const from = date(query.get("from"));
  const to = date(query.get("to"));
  const page = Math.min(
    1000,
    Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1),
  );
  const exporting = query.get("format") === "csv";
  try {
    const view = query.get("view");
    if (view) {
      if (!isId(view))
        return html(
          panel(
            "leads",
            "Lead details",
            "Registration",
            "<p>Lead not found.</p>",
          ),
          404,
        );
      const sql = db();
      const [record] = await sql`SELECT payload FROM leads WHERE id = ${view}`;
      if (!record)
        return html(
          panel(
            "leads",
            "Lead details",
            "Registration",
            "<p>Lead not found.</p>",
          ),
          404,
        );
      const lead = storedJson<Lead>(record.payload);
      const jobs =
        await sql`SELECT channel, attempts, delivered_at, error_code, provider_message_id FROM lead_deliveries WHERE lead_id = ${view} ORDER BY channel`;
      const details = emailGroups(lead)
        .map(
          ({ title, rows }) =>
            `<section class="card"><h2>${escape(title)}</h2><dl>${rows.map(({ label, value, href }) => `<dt>${escape(label)}</dt><dd>${href ? `<a href="${escape(href)}" rel="noopener noreferrer">${escape(value)}</a>` : escape(value || "—")}</dd>`).join("")}</dl></section>`,
        )
        .join("");
      const delivery = jobs
        .map(
          (job) =>
            `<dt>${escape(String(job.channel))}</dt><dd>${job.delivered_at ? "Accepted by the provider" : "Pending"} · ${Number(job.attempts)} attempt(s)${job.error_code ? ` · ${escape(String(job.error_code))}` : ""}${job.provider_message_id ? ` · ${escape(String(job.provider_message_id))}` : ""}</dd>`,
        )
        .join("");
      return html(
        panel(
          "leads",
          lead.values.name,
          "Registration details",
          `<p><a class="btn secondary" href="${adminPath}?tab=leads">Back to leads</a></p>${details}<section class="card"><h2>Delivery</h2><dl>${delivery || "<dd>No delivery jobs</dd>"}</dl></section>`,
        ),
      );
    }
    if (exporting) {
      const encoder = new TextEncoder();
      let cursor: Pick<Lead, "id" | "registeredAt"> | undefined;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              "\uFEFFName,Mobile,WhatsApp,Email,City,Country,Interest,Language,Registered (Asia/Dhaka),Admin email\r\n",
            ),
          );
        },
        async pull(controller) {
          const records = await getLeads(
            interest,
            city,
            from,
            to,
            400,
            0,
            cursor,
          );
          if (records.length) {
            const body = records
              .map(({ lead, emailed }) =>
                [
                  csv(lead.values.name),
                  csv(lead.values.mobile),
                  csv(lead.values.whatsapp),
                  csv(lead.values.email),
                  csv(lead.city),
                  csv(lead.country),
                  csv(interestLabels[lead.values.interest], true),
                  csv(languageLabels[lead.values.language], true),
                  csv(clock.format(new Date(lead.registeredAt)), true),
                  csv(emailed ? "Sent" : "Pending", true),
                ].join(","),
              )
              .join("\r\n");
            controller.enqueue(encoder.encode(body + "\r\n"));
          }
          cursor = records.at(-1)?.lead;
          if (records.length < 400) controller.close();
        },
      });
      return new Response(stream, {
        headers: {
          ...responseHeaders,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="atomy-bangladesh-leads.csv"',
        },
      });
    }

    const records = await getLeads(
      interest,
      city,
      from,
      to,
      51,
      (page - 1) * 50,
    );
    const rows = records
      .slice(0, 50)
      .map(({ lead, emailed }) => {
        const values = [
          lead.values.name,
          lead.values.mobile,
          lead.values.whatsapp,
          lead.values.email || "—",
          lead.city,
          lead.country,
          interestLabels[lead.values.interest],
          languageLabels[lead.values.language],
          clock.format(new Date(lead.registeredAt)),
          emailed ? "Sent" : "Pending",
        ];
        return `<tr>${values.map((value) => `<td>${escape(value)}</td>`).join("")}<td><a class="btn secondary" href="${adminPath}?tab=leads&view=${encodeURIComponent(lead.id)}">View</a></td></tr>`;
      })
      .join("");
    const options = Object.entries(interestLabels)
      .map(
        ([value, label]) =>
          `<option value="${value}" ${interest === value ? "selected" : ""}>${label}</option>`,
      )
      .join("");
    const filter = new URLSearchParams({
      tab: "leads",
      interest,
      city,
      from,
      to,
    });
    const link = (parameters: Record<string, string>) =>
      escape(
        `${adminPath}?${new URLSearchParams({ ...Object.fromEntries(filter), ...parameters })}`,
      );
    return html(
      panel(
        "leads",
        "Registration leads",
        "Find registrations, view full details, and export them.",
        `
      <section class="card"><form class="filters" action="${adminPath}" method="get">${hidden("tab", "leads")}
      <label>Interest<select name="interest"><option value="">All interests</option>${options}</select></label>
      <label>City or district<input name="city" value="${escape(city)}"></label><label>From<input name="from" type="date" value="${from}"></label><label>Through<input name="to" type="date" value="${to}"></label>
      <button>Apply filters</button><a class="btn secondary" href="${link({ format: "csv" })}">Export CSV</a></form></section>
      <section class="card"><div class="table"><table><thead><tr>${["Name", "Mobile", "WhatsApp", "Email", "City", "Country", "Interest", "Language", "Registered (Asia/Dhaka)", "Admin email", "Details"].map((field) => `<th scope="col">${field}</th>`).join("")}</tr></thead><tbody>${rows || '<tr><td colspan="11">No matching registrations.</td></tr>'}</tbody></table></div>
      <nav class="pager" aria-label="Pagination">${page > 1 ? `<a class="btn secondary" href="${link({ page: String(page - 1) })}">Previous page</a>` : ""}<span>Page ${page}</span>${records.length > 50 ? `<a class="btn secondary" href="${link({ page: String(page + 1) })}">Next page</a>` : ""}</nav></section>`,
      ),
    );
  } catch {
    return html(
      panel(
        "leads",
        "Registration leads",
        "Database unavailable",
        "<section class='card'>Check DATABASE_URL and import the schema for your database.</section>",
      ),
      503,
    );
  }
}

function member<T extends string>(
  values: Record<T, string>,
  value: unknown,
  fallback: T,
): T {
  return typeof value === "string" && Object.hasOwn(values, value)
    ? (value as T)
    : fallback;
}

class AdminInputError extends Error {}
class RequestTooLarge extends Error {}

async function boundedFormData(request: Request) {
  const limit = 3_100_000;
  if (Number(request.headers.get("content-length")) > limit)
    throw new RequestTooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new AdminInputError("The form is missing.");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new RequestTooLarge();
      }
      parts.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  try {
    return await new Response(bytes, {
      headers: { "Content-Type": request.headers.get("content-type") || "" },
    }).formData();
  } catch {
    throw new AdminInputError("The form could not be read.");
  }
}

function requiredField(form: FormData, name: string, max = 3000) {
  const value = form.get(name);
  if (typeof value !== "string" || value.length > max)
    throw new AdminInputError("One of the fields is missing or too long.");
  return value.trim();
}

function imageId(form: FormData, name: string) {
  const id = requiredField(form, name, 36);
  if (id && !isId(id)) throw new AdminInputError("Select a valid media image.");
  return id;
}

function readSeo(form: FormData): SeoSettings {
  const settings: SeoSettings = { additional: {} };
  for (const key of Object.keys(seoFields) as (keyof typeof seoFields)[]) {
    const value = requiredField(form, key);
    if (!value) continue;
    if (key === "canonical" || key === "ogUrl") {
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        throw new AdminInputError("Enter a full HTTP or HTTPS URL.");
      }
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      )
        throw new AdminInputError("Enter a full HTTP or HTTPS URL.");
    }
    if (
      key === "twitterCard" &&
      !["summary", "summary_large_image"].includes(value)
    )
      throw new AdminInputError("Choose a supported X card type.");
    settings[key] = value;
  }
  const extra = requiredField(form, "additional", 12000);
  if (!extra) return settings;
  let additional: unknown;
  try {
    additional = JSON.parse(extra);
  } catch {
    throw new AdminInputError(
      "Additional meta tags must be a valid JSON object.",
    );
  }
  if (
    !additional ||
    typeof additional !== "object" ||
    Array.isArray(additional)
  )
    throw new AdminInputError("Additional meta tags must be a JSON object.");
  for (const [key, value] of Object.entries(additional)) {
    if (
      !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,79}$/.test(key) ||
      /^(og:|twitter:|robots$|description$|keywords$|author$|google-site-verification$|viewport$|charset$)/i.test(
        key,
      ) ||
      ["constructor", "prototype", "__proto__"].includes(key.toLowerCase()) ||
      typeof value !== "string" ||
      value.length > 1000
    )
      throw new AdminInputError(
        "Use custom tag names and plain text values. Standard tags have dedicated fields.",
      );
    settings.additional[key] = value;
  }
  return settings;
}

function go(params: URLSearchParams) {
  return new Response(null, {
    status: 303,
    headers: { ...responseHeaders, Location: `${adminPath}?${params}` },
  });
}

export async function POST(request: Request) {
  const unauthorized = await authenticate(request);
  if (unauthorized) return unauthorized;
  const origin = request.headers.get("origin");
  if (
    origin !== site.url.origin &&
    (hosted() || origin !== new URL(request.url).origin)
  )
    return new Response("Invalid request origin", {
      status: 403,
      headers: responseHeaders,
    });
  const back = new URLSearchParams({ tab: "content", status: "saved" });
  try {
    const form = await boundedFormData(request);
    const action = requiredField(form, "action", 25);
    const locale = form.get("lang") === "bn" ? "bn" : "en";
    if (action === "content" || action === "images") {
      const group = member(contentGroups, form.get("group"), "hero");
      back.set("group", group);
      back.set("lang", locale);
      if (action === "content") {
        const entries = Object.fromEntries(
          Object.keys(contentFields(locale, group)).map((key) => [
            key,
            requiredField(form, `copy:${key}`),
          ]),
        );
        await saveText(locale, entries);
      } else {
        const entries = Object.fromEntries(
          Object.keys(imageSlots).map((key) => [
            key,
            imageId(form, `image:${key}`),
          ]),
        );
        await saveImages(entries);
      }
    } else if (action === "seo") {
      const page: SeoPage = member(seoPages, form.get("page"), "home");
      back.set("tab", "seo");
      back.set("page", page);
      back.set("lang", locale);
      await saveSeo(locale, page, readSeo(form), imageId(form, "image"));
    } else if (
      action === "upload" ||
      action === "media-edit" ||
      action === "media-delete"
    ) {
      back.set("tab", "media");
      if (action === "upload") {
        const file = form.get("file");
        if (!(file instanceof File))
          throw new AdminInputError("Choose an image to upload.");
        await uploadMedia(file, requiredField(form, "alt", 500));
        back.set("status", "uploaded");
      } else {
        const id = imageId(form, "id");
        if (!id) throw new AdminInputError("Select a valid media image.");
        if (action === "media-edit") {
          const filename = requiredField(form, "filename", 180);
          if (!filename) throw new AdminInputError("Enter an image name.");
          await updateMedia(id, requiredField(form, "alt", 500), filename);
        } else {
          await deleteMedia(id);
          back.set("status", "deleted");
        }
      }
    } else {
      throw new AdminInputError("Unknown admin action.");
    }
    return go(back);
  } catch (error) {
    if (error instanceof RequestTooLarge)
      return new Response("Upload is larger than 3 MB.", {
        status: 413,
        headers: responseHeaders,
      });
    const code = (error as { code?: string }).code;
    if (
      back.get("tab") === "media" &&
      (code === "23001" ||
        code === "23503" ||
        code === "ER_ROW_IS_REFERENCED_2")
    ) {
      back.set("status", "inUse");
      return go(back);
    }
    back.delete("status");
    const message =
      error instanceof AdminInputError || error instanceof MediaInputError
        ? error.message
        : "The change could not be saved. Check the database and try again.";
    return html(
      panel(
        member(tabs, back.get("tab"), "content"),
        "Unable to save",
        message,
        `<p><a class="btn secondary" href="${adminPath}?${escape(back.toString())}">Return to editor</a></p>`,
      ),
      error instanceof AdminInputError || error instanceof MediaInputError
        ? 400
        : 503,
    );
  }
}
