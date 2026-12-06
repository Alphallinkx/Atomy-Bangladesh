import "server-only";

import {
  createPool,
  type Pool,
  type PoolConnection,
  type QueryResult,
  type RowDataPacket,
} from "mysql2/promise";

import { mysqlSettings } from "@/lib/server/database-settings";

type SqlValue = string | number | boolean | Buffer | null;
let pool: Pool | undefined;

function getPool() {
  if (pool) return pool;
  const settings = mysqlSettings();
  if (!settings) throw new Error("MySQL is not configured");
  pool = createPool({
    ...settings,
    charset: "utf8mb4",
    timezone: "Z",
    connectionLimit: 4,
    maxIdle: 1,
    idleTimeout: 10_000,
    connectTimeout: 5_000,
  });
  return pool;
}

export function db(connection: Pool | PoolConnection = getPool()) {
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

export async function transaction<Result>(
  work: (sql: ReturnType<typeof db>) => Promise<Result>,
) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(db(connection));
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

export async function closeDatabase() {
  await pool?.end();
  pool = undefined;
}

export function storedJson<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

export function mysqlDate(iso: string) {
  return iso.slice(0, 23).replace("T", " ");
}
