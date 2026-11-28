import assert from "node:assert/strict";
import test from "node:test";
import { previewLead } from "../lib/email-content";
import { adminRecipients } from "../lib/email-settings";
import { sendRegistrationEmail } from "../lib/registration-email";

test("defaults intake email to the campaign inbox and supports explicit overrides", () => {
  assert.deepEqual(adminRecipients(""), ["ahmadmanan404@gmail.com"]);
  assert.deepEqual(
    adminRecipients(" ops@example.com, inbox@example.com,ops@example.com "),
    ["ops@example.com", "inbox@example.com"],
  );
});

test("sends both registration emails through Resend and reports transient failures", async (t) => {
  const testEnv = {
    RESEND_API_KEY: "fake-test-key",
    FROM_EMAIL: "Atomy Bangladesh <updates@example.com>",
    CONTACT_EMAIL: "contact@example.com",
    ADMIN_EMAIL: "",
  };
  const previous = Object.fromEntries(
    Object.keys(testEnv).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, testEnv);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const requests: {
    url: string;
    key: string | null;
    body: Record<string, unknown>;
  }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    requests.push({
      url,
      key: new Headers(init.headers).get("Idempotency-Key"),
      body: JSON.parse(String(init.body)),
    });
    if (requests.length === 3) {
      return Response.json(
        {
          name: "rate_limit_exceeded",
          message: "Rate limited",
          statusCode: 429,
        },
        { status: 429, headers: { "Retry-After": "45" } },
      );
    }
    return Response.json({ id: `test-email-${requests.length}` });
  });

  assert.deepEqual(await sendRegistrationEmail(previewLead, "admin"), {
    providerMessageId: "test-email-1",
  });
  const [admin] = requests;
  assert.match(admin.url, /\/emails$/);
  assert.equal(admin.key, `atomy/admin/${previewLead.id}`);
  assert.deepEqual(admin.body.to, ["ahmadmanan404@gmail.com"]);
  assert.equal(admin.body.reply_to, previewLead.values.email);
  assert.match(String(admin.body.html), /New pre-launch registration/);
  assert.match(String(admin.body.text), /WhatsApp: \+8801700000000/);

  assert.deepEqual(await sendRegistrationEmail(previewLead, "confirmation"), {
    providerMessageId: "test-email-2",
  });
  const confirmation = requests[1];
  assert.deepEqual(confirmation.body.to, [previewLead.values.email]);
  assert.equal(confirmation.body.reply_to, testEnv.CONTACT_EMAIL);
  assert.match(String(confirmation.body.text), /হোয়াটসঅ্যাপ/);

  assert.deepEqual(await sendRegistrationEmail(previewLead, "admin"), {
    errorCode: "resend_rate_limit_exceeded",
    retryAfterSeconds: 45,
  });
  assert.equal(requests[2].key, admin.key);
});
