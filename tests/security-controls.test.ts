import assert from "node:assert/strict";
import test from "node:test";

import { submissionSchema } from "@/features/registration/registration-schema";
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
