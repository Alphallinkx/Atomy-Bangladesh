import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import test from "node:test";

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
    ADMIN_PASSWORD: undefined,
    ADMIN_PASSWORD_HASH: derived.stdout.trim(),
  });
  const request = (user: string, secret: string) =>
    new Request("http://localhost/admin", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${user}:${secret}`).toString("base64")}`,
      },
    });
  assert.equal(await authorizeAdmin(request("admin", password)), 200);
  assert.equal(await authorizeAdmin(request("unexpected", password)), 401);
  assert.equal(await authorizeAdmin(request("admin", "incorrect")), 401);
});
