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
  process.stdout.write(
    `${salt.toString("base64url")}.${verifier.toString("base64url")}\n`,
  );
} finally {
  password.fill(0);
}
