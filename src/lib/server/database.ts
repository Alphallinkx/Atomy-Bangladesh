import "server-only";

import { neon } from "@neondatabase/serverless";
import {
  createPool,
  type Pool,
  type PoolConnection,
  type QueryResult,
  type RowDataPacket,
} from "mysql2/promise";

import { usesMariaDb } from "@/lib/server/env";

export { usesMariaDb } from "@/lib/server/env";

type SqlValue = string | number | boolean | Buffer | null;

let mariaPool: Pool | undefined;

export async function closeMariaPool() {
  await mariaPool?.end();
  mariaPool = undefined;
}

function databaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Database is not configured");
  return url;
}

export function postgresDb() {
  return neon(databaseUrl());
}

function getMariaPool() {
  if (mariaPool) return mariaPool;
  const url = new URL(databaseUrl());
  mariaPool = createPool({
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    charset: "utf8mb4",
    timezone: "Z",
    connectionLimit: 4,
    connectTimeout: 5000,
  });
  return mariaPool;
}

export function mariaQuery(connection: Pool | PoolConnection = getMariaPool()) {
  return async <Result extends QueryResult = RowDataPacket[]>(
    strings: TemplateStringsArray,
    ...values: SqlValue[]
  ): Promise<Result> => {
    const [result] = await connection.execute<Result>(
      strings.join("?"),
      values,
    );
    return result;
  };
}

export function db() {
  return usesMariaDb() ? mariaQuery() : postgresDb();
}

export async function mariaTransaction<Result>(
  work: (sql: ReturnType<typeof mariaQuery>) => Promise<Result>,
) {
  const connection = await getMariaPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(mariaQuery(connection));
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
    }
    throw error;
  } finally {
    connection.release();
  }
}

export function storedJson<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

export function mariaDate(iso: string) {
  return iso.slice(0, 23).replace("T", " ");
}
