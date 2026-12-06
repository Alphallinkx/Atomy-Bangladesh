import "server-only";

import { argon2, createHash, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { site } from "@/config/site";
<<<<<<< HEAD
<<<<<<< HEAD
import { db } from "@/lib/server/database";
import {
  adminLoginLocked,
  recordAdminLoginFailure,
  requestIp,
  scopedLimit,
} from "@/lib/server/services";
=======
import { requestIp, scopedLimit } from "@/lib/server/services";
>>>>>>> parent of 71cba3a (commit)
=======
import { requestIp, scopedLimit } from "@/lib/server/services";
>>>>>>> parent of 71cba3a (commit)

const derive = promisify(argon2);
export const hosted = () =>
  process.env.NODE_ENV === "production" &&
  (process.env.VERCEL === "1" || site.url.protocol === "https:");
const passwordDigest = (input: string) =>
  createHash("sha256").update(input).digest();

export async function authorizeAdmin(request: Request) {
  if (process.env.ADMIN_ENABLED !== "true") return 404;
<<<<<<< HEAD
=======
  const verifier = process.env.ADMIN_PASSWORD_HASH;
  const localPassword = hosted() ? undefined : process.env.ADMIN_PASSWORD;
  if (!verifier && !localPassword) return 404;
>>>>>>> parent of c372b7e (before production commit)
  const credential = request.headers.get("authorization") ?? "";
  if (!credential) return 401;
  let verifier: string;
  try {
    if (!(await scopedLimit("admin", requestIp(request.headers)))) return 429;
<<<<<<< HEAD
<<<<<<< HEAD
    if (await adminLoginLocked()) return 429;
    const [account] =
      await db()`SELECT password_hash FROM admin_accounts WHERE username = ${"admin"}`;
    if (typeof account?.password_hash !== "string") return 503;
    verifier = account.password_hash;
=======
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of 71cba3a (commit)
  } catch {
    return 503;
  }
  const encoded =
    credential.startsWith("Basic ") && credential.length <= 512
      ? credential.slice(6)
      : "";
  const decoded = Buffer.from(encoded, "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  const user = separator < 0 ? "" : decoded.slice(0, separator);
  const password = separator < 0 ? "" : decoded.slice(separator + 1);
  if (Buffer.byteLength(user) > 64 || Buffer.byteLength(password) > 256)
    return 401;
  const validUser = timingSafeEqual(
    passwordDigest(user),
    passwordDigest("admin"),
  );
  if (verifier) {
    const [salt, recorded] = verifier.split(".");
    if (
      !salt ||
      !recorded ||
      !/^[\w-]{22}$/.test(salt) ||
      !/^[\w-]{43}$/.test(recorded)
    )
      return 503;
    const expected = Buffer.from(recorded, "base64url");
    const key = await derive("argon2id", {
      message: Buffer.from(password),
      nonce: Buffer.from(salt, "base64url"),
      parallelism: 1,
      tagLength: 32,
      memory: 19456,
      passes: 2,
    });
    return timingSafeEqual(key, expected) && validUser ? 200 : 401;
  }
  return timingSafeEqual(
    passwordDigest(password),
    passwordDigest(localPassword ?? ""),
  ) && validUser
    ? 200
    : 401;
}
