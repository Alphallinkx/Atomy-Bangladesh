import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import test from "node:test";

import { neonConfig } from "@neondatabase/serverless";

import { submissionSchema } from "@/features/registration/registration-schema";
import { authorizeAdmin } from "@/lib/server/admin-auth";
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

test("standalone registration has one shared limit for untrusted IP headers", async () => {
  for (let i = 0; i < 20; i++) {
    const headers = new Headers({ "x-forwarded-for": `192.0.2.${i + 1}` });
    const ip = requestIp(headers);
    assert.equal(ip, "");
    assert.equal(await scopedLimit("registration", ip), i < 5);
  }
});

<<<<<<< HEAD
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
    DATABASE_URL: "mysql://fixture:fixture@localhost/atomy",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "fixture",
    TURNSTILE_SECRET_KEY: "fixture",
    EMAIL_PROVIDER: "namecheap",
    SMTP_USER: "support@example.test",
    SMTP_PASS: "fixture",
  });
});

test("registration fails closed when Redis is missing", async (t) => {
  t.mock.property(process, "env", { NODE_ENV: "test" });
  await assert.rejects(scopedLimit("registration", ""), /not configured/);
});

<<<<<<< HEAD
<<<<<<< HEAD
test("Meta test event codes are accepted only on Vercel preview deployments", () => {
  const env = {
    NODE_ENV: "production" as const,
    META_TEST_EVENT_CODE: "fixture",
  };
  assert.throws(() => validateRuntimeEnvironment(env), /META_TEST_EVENT_CODE/);
  assert.equal(metaTestEventCode(env), undefined);
  assert.equal(
    metaTestEventCode({ ...env, VERCEL: "1", VERCEL_ENV: "production" }),
    undefined,
  );
  assert.equal(
    metaTestEventCode({ ...env, VERCEL: "1", VERCEL_ENV: "preview" }),
    "fixture",
  );
});

test("admin verifies the database hash and enforces the login cooldown", async (t) => {
=======
=======
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of c372b7e (before production commit)
test("admin verifies Argon2id Basic credentials without a plaintext setting", async (t) => {
>>>>>>> parent of 71cba3a (commit)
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
<<<<<<< HEAD
    DATABASE_URL: "postgresql://fixture:fixture@database.example.test/atomy",
    UPSTASH_REDIS_REST_URL: "https://redis.example.test",
    UPSTASH_REDIS_REST_TOKEN: "fixture",
    RATE_LIMIT_SALT: "fixture",
<<<<<<< HEAD
  });
<<<<<<< HEAD
  const originalFetch = neonConfig.fetchFunction;
  let accountExists = true;
  neonConfig.fetchFunction = async (_url: string, options?: RequestInit) => {
    assert.deepEqual(JSON.parse(String(options?.body)).params, ["admin"]);
    return Response.json({
      fields: [{ name: "password_hash", dataTypeID: 25 }],
      rows: accountExists ? [[derived.stdout.trim()]] : [],
    });
  };
  t.after(() => {
    neonConfig.fetchFunction = originalFetch;
  });
  let failures = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, options: RequestInit) => {
      const commands = JSON.parse(String(options.body)) as string[][];
      return Response.json(
        commands.map(([command, ...args]) => {
          if (command === "get") return { result: failures || null };
          if (command === "eval") {
            assert.equal(args.at(-1), 600);
            return { result: ++failures };
          }
          assert.equal(command, "evalsha");
          return { result: [119, 120] };
        }),
      );
    },
=======
  t.mock.method(globalThis, "fetch", async () =>
    Response.json([{ result: [119, 120] }]),
>>>>>>> parent of 71cba3a (commit)
=======
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json([{ result: [119, 120] }]),
>>>>>>> parent of 71cba3a (commit)
  );
=======
    ADMIN_PASSWORD: undefined,
    ADMIN_PASSWORD_HASH: derived.stdout.trim(),
  });
>>>>>>> parent of c372b7e (before production commit)
  const request = (user: string, secret: string) =>
    new Request("http://localhost/admin", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${user}:${secret}`).toString("base64")}`,
      },
    });
  assert.equal(await authorizeAdmin(request("admin", password)), 200);
  assert.equal(await authorizeAdmin(request("unexpected", password)), 401);
  assert.equal(await authorizeAdmin(request("admin", "incorrect")), 401);
<<<<<<< HEAD
<<<<<<< HEAD
  for (let i = 3; i <= 10; i++) {
    assert.equal(
      await authorizeAdmin(request("admin", "incorrect", `192.0.2.${i}`)),
      i === 10 ? 429 : 401,
    );
  }
  assert.equal(await authorizeAdmin(request("admin", password)), 429);
  assert.equal(failures, 10);
  failures = 0;
  accountExists = false;
  assert.equal(await authorizeAdmin(request("admin", password)), 503);
  accountExists = true;
  assert.equal(await authorizeAdmin(request("admin", password)), 200);
=======
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of 71cba3a (commit)
});
