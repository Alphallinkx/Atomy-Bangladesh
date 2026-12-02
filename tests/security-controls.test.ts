import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import test from "node:test";

import { submissionSchema } from "@/features/registration/registration-schema";
import { authorizeAdmin } from "@/lib/server/admin-auth";
import { validateRuntimeEnvironment } from "@/lib/server/env";
import { requestIp, scopedLimit } from "@/lib/server/services";

import { fakeInput } from "./test-data";

test("registration accepts valid input and rejects invalid or oversized fields", () => {
  assert.equal(submissionSchema.safeParse(fakeInput()).success, true);
  for (const values of [
    {},
    fakeInput({ name: "" }),
    fakeInput({ name: "x".repeat(101) }),
    fakeInput({ name: "Markup <example>" }),
    fakeInput({ email: "hello@example.test\n" }),
  ]) {
    assert.equal(submissionSchema.safeParse(values).success, false);
  }
});

test("standalone registration ignores untrusted IP headers", (t) => {
  t.mock.property(process, "env", { NODE_ENV: "test" });
  for (let i = 0; i < 20; i++) {
    const headers = new Headers({ "x-forwarded-for": `192.0.2.${i + 1}` });
    assert.equal(requestIp(headers), "");
  }
});

test("production rejects missing configuration and localhost", () => {
  assert.throws(
    () =>
      validateRuntimeEnvironment({
        NODE_ENV: "production",
        SITE_URL: "http://localhost:3000",
      }),
    (error: Error) => {
      for (const key of [
        "SITE_URL",
        "DATABASE_URL",
        "TURNSTILE_SECRET_KEY",
        "UPSTASH_REDIS_REST_URL",
        "CRON_SECRET",
        "EMAIL_PROVIDER settings",
      ])
        assert.ok(error.message.includes(key), `Expected an error for ${key}`);
      return true;
    },
  );
});

test("production accepts a complete Namecheap deployment configuration", () => {
  validateRuntimeEnvironment({
    NODE_ENV: "production",
    SITE_URL: "https://campaign.example.test",
    DATABASE_URL: "postgresql://database.example.test/atomy",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "fixture",
    TURNSTILE_SECRET_KEY: "fixture",
    UPSTASH_REDIS_REST_URL: "https://redis.example.test",
    UPSTASH_REDIS_REST_TOKEN: "fixture",
    RATE_LIMIT_SALT: "a".repeat(32),
    CRON_SECRET: "b".repeat(32),
    EMAIL_PROVIDER: "namecheap",
    SMTP_USER: "support@example.test",
    SMTP_PASS: "fixture",
  });
});

test("registration fails closed when Redis is missing", async (t) => {
  t.mock.property(process, "env", { NODE_ENV: "test" });
  await assert.rejects(scopedLimit("registration", ""), /not configured/);
});

test("admin verifies Argon2id Basic credentials without a plaintext setting", async (t) => {
  const password = randomBytes(24).toString("base64url");
  const derived = spawnSync(
    process.execPath,
    ["scripts/hash-admin-password.mjs"],
    {
      input: password,
      encoding: "utf8",
    },
  );
  assert.equal(derived.status, 0);
  t.mock.property(process, "env", {
    ...process.env,
    ADMIN_ENABLED: "true",
    ADMIN_PASSWORD_HASH: derived.stdout.trim(),
    UPSTASH_REDIS_REST_URL: "https://redis.example.test",
    UPSTASH_REDIS_REST_TOKEN: "fixture",
    RATE_LIMIT_SALT: "fixture",
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json([{ result: [119, 120] }]),
  );
  const request = (user: string, secret: string) =>
    new Request("http://localhost/atomyadmin", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${user}:${secret}`).toString("base64")}`,
      },
    });
  assert.equal(await authorizeAdmin(request("admin", password)), 200);
  assert.equal(await authorizeAdmin(request("unexpected", password)), 401);
  assert.equal(await authorizeAdmin(request("admin", "incorrect")), 401);
});
