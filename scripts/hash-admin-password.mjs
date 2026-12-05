import { argon2, randomBytes } from "node:crypto";
import { promisify } from "node:util";

const chunks = [];
let length = 0;
for await (const chunk of process.stdin) {
  length += chunk.length;
  if (length > 256) throw new Error("Password exceeds 256 bytes.");
  chunks.push(chunk);
}
if (length < 16) throw new Error("Use a password with at least 16 bytes.");
const password = Buffer.concat(chunks);
const salt = randomBytes(16);
try {
  const verifier = await promisify(argon2)("argon2id", {
    message: password,
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  const hash = `${salt.toString("base64url")}.${verifier.toString("base64url")}`;
  const sql = `INSERT INTO admin_accounts (username, password_hash) VALUES ('admin', '${hash}')`;
  const format = process.argv[2];
  const output =
    format === "--mariadb-sql"
      ? `${sql} ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash);`
      : format === "--postgres-sql"
        ? `${sql} ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;`
        : hash;
  process.stdout.write(`${output}\n`);
} finally {
  password.fill(0);
}
