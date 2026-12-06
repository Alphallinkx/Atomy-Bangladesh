import assert from "node:assert/strict";
import test from "node:test";

import { submissionSchema } from "@/features/registration/registration-schema";
import { mysqlSettings } from "@/lib/server/database-settings";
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
        "MySQL settings",
        "TURNSTILE_SECRET_KEY",
        "RATE_LIMIT_SALT",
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
    DB_HOST: "database.example.test",
    DB_PORT: "3306",
    DB_USER: "fixture",
    DB_PASSWORD: "fixture",
    DB_NAME: "atomy",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "fixture",
    TURNSTILE_SECRET_KEY: "fixture",
    RATE_LIMIT_SALT: "a".repeat(32),
    CRON_SECRET: "b".repeat(32),
    EMAIL_PROVIDER: "namecheap",
    SMTP_USER: "support@example.test",
    SMTP_PASS: "fixture",
  });
});

test("registration fails closed when rate-limit settings are missing", async (t) => {
  t.mock.property(process, "env", { NODE_ENV: "test" });
  await assert.rejects(scopedLimit("registration", ""), /not configured/);
});

test("MySQL accepts raw passwords and verifies remote TLS", () => {
  const config = mysqlSettings({
    NODE_ENV: "production",
    VERCEL: "1",
    DB_HOST: "database.example.test",
    DB_USER: "app",
    DB_PASSWORD: "fixture@/#",
    DB_NAME: "atomy",
  });
  assert.equal(config?.password, "fixture@/#");
  assert.equal(config?.port, 3306);
  assert.equal(config?.ssl?.rejectUnauthorized, true);
  assert.equal(config?.ssl?.verifyIdentity, true);
  assert.equal(
    mysqlSettings({
      NODE_ENV: "production",
      DATABASE_URL: "mysql://app:fixture%40%2F%23@127.0.0.1:3306/atomy",
    })?.password,
    "fixture@/#",
  );
  assert.equal(
    mysqlSettings({
      NODE_ENV: "production",
      VERCEL: "1",
      DATABASE_URL: "mysql://app:fixture@127.0.0.1/atomy",
    }),
    undefined,
  );
  assert.equal(
    mysqlSettings({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://app:fixture@database.example.test/atomy",
    }),
    undefined,
  );
});
