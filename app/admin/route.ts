import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/lead-store";
import { interestLabels, languageLabels, type Lead } from "@/lib/lead";

const responseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  dateStyle: "short",
  timeStyle: "short",
});

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );

function sameCredentials(actual: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(actual), digest(expected));
}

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
  const rows = await sql`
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
    lead: row.payload as Lead,
    emailed: Boolean(row.emailed),
  }));
}

export async function GET(request: Request) {
  const password = process.env.ADMIN_PASSWORD;
  if (process.env.ADMIN_ENABLED !== "true" || !password)
    return new Response(null, { status: 404, headers: responseHeaders });
  const header = request.headers.get("authorization") || "";
  const expected = `Basic ${Buffer.from(`admin:${password}`).toString("base64")}`;
  if (!sameCredentials(header, expected))
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        ...responseHeaders,
        "WWW-Authenticate": 'Basic realm="Atomy Bangladesh", charset="UTF-8"',
      },
    });
  const query = new URL(request.url).searchParams;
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
        return `<tr>${values.map((value) => `<td>${escape(value)}</td>`).join("")}</tr>`;
      })
      .join("");
    const options = Object.entries(interestLabels)
      .map(
        ([value, label]) =>
          `<option value="${value}" ${interest === value ? "selected" : ""}>${label}</option>`,
      )
      .join("");
    const filter = new URLSearchParams({ interest, city, from, to });
    const link = (parameters: Record<string, string>) =>
      escape(
        `/admin?${new URLSearchParams({ ...Object.fromEntries(filter), ...parameters })}`,
      );
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Atomy Bangladesh registrations</title><style>
      body{font:15px system-ui,sans-serif;color:#0b274a;background:#f2f8fd;margin:0;padding:clamp(12px,4vw,56px)}h1{font-size:clamp(24px,4vw,36px);margin:0 0 24px}form,nav{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin:18px 0}label{display:grid;gap:4px;font-weight:600}input,select,button,a{font:inherit;border-radius:6px;padding:9px 12px;border:1px solid #a9c3de;background:white;color:#103d75}button,a{display:inline-block;cursor:pointer;font-weight:700}button{background:#0b4ea2;color:white}table{width:100%;background:white;border-collapse:collapse;text-align:left}th,td{padding:10px;border-bottom:1px solid #dbe9f4;min-width:88px}th{background:#dcecff}div{overflow:auto}
      </style></head><body><main><h1>Atomy Bangladesh registrations</h1><form action="/admin" method="get">
      <label>Interest<select name="interest"><option value="">All interests</option>${options}</select></label>
      <label>City or district<input name="city" value="${escape(city)}"></label><label>From<input name="from" type="date" value="${from}"></label><label>Through<input name="to" type="date" value="${to}"></label>
      <button>Apply filters</button><a href="${link({ format: "csv" })}">Export CSV</a></form>
      <div><table><thead><tr>${["Name", "Mobile", "WhatsApp", "Email", "City", "Country", "Interest", "Language", "Registered (Asia/Dhaka)", "Admin email"].map((field) => `<th scope="col">${field}</th>`).join("")}</tr></thead><tbody>${rows || '<tr><td colspan="10">No matching registrations.</td></tr>'}</tbody></table></div>
      <nav aria-label="Pagination">${page > 1 ? `<a href="${link({ page: String(page - 1) })}">Previous page</a>` : ""}<span>Page ${page}</span>${records.length > 50 ? `<a href="${link({ page: String(page + 1) })}">Next page</a>` : ""}</nav>
      </main></body></html>`,
      {
        headers: {
          ...responseHeaders,
          "Content-Type": "text/html; charset=utf-8",
        },
      },
    );
  } catch {
    return new Response("Registrations are temporarily unavailable.", {
      status: 503,
      headers: responseHeaders,
    });
  }
}
