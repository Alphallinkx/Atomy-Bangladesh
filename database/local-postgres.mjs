import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const path = new URL("../.local-data/postgres/", import.meta.url);
const schema = new URL("./schema.sql", import.meta.url);
const endpoint = "https://api.atomy-local.invalid/sql";

let opening;
async function openDatabase() {
  await mkdir(path, { recursive: true, mode: 0o700 });
  const db = await PGlite.create(fileURLToPath(path));
  await db.exec(await readFile(schema, "utf8"));
  return db;
}

function rawValue(value) {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return value ? "t" : "f";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

async function query(db, { query, params }) {
  const result = await db.query(query, params, { rowMode: "array" });
  return { ...result, rows: result.rows.map((row) => row.map(rawValue)) };
}

// Match only the synthetic Neon endpoint used by dev-local. Other fetches
// continue through Next's normal networking path.
if (process.env.ATOMY_LOCAL_POSTGRES === "1") {
  const fetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url) !== endpoint) return fetch(url, init);
    try {
      const payload = JSON.parse(init.body);
      const db = await (opening ??= openDatabase());
      if (!payload.queries) return Response.json(await query(db, payload));
      const results = await db.transaction(async (tx) => {
        const rows = [];
        for (const statement of payload.queries) {
          rows.push(await query(tx, statement));
        }
        return rows;
      });
      return Response.json({ results });
    } catch (error) {
      return Response.json(
        { message: error.message, code: error.code },
        { status: 400 },
      );
    }
  };
}
