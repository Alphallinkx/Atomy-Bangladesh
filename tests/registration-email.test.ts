import assert from "node:assert/strict";
import test from "node:test";

import nodemailer from "nodemailer";

import { previewLead } from "@/lib/server/email-content";
import { adminRecipients, emailSettings } from "@/lib/server/email-settings";
import { sendRegistrationEmail } from "@/lib/server/registration-email";

test("defaults intake email to the campaign inbox and supports explicit overrides", () => {
  assert.deepEqual(adminRecipients(""), ["support@atomydiamonds.com"]);
  assert.deepEqual(
    adminRecipients(" ops@example.com, inbox@example.com,ops@example.com "),
    ["ops@example.com", "inbox@example.com"],
  );
});

test("sends both registration emails through Resend and reports transient failures", async (t) => {
  const testEnv = {
    EMAIL_PROVIDER: "resend",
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
  assert.ok(admin);
  assert.match(admin.url, /\/emails$/);
  assert.equal(admin.key, `atomy/admin/${previewLead.id}`);
  assert.deepEqual(admin.body.to, ["support@atomydiamonds.com"]);
  assert.equal(admin.body.reply_to, previewLead.values.email);
  assert.match(String(admin.body.html), /New pre-launch registration/);
  assert.match(String(admin.body.text), /WhatsApp: \+8801700000000/);

  assert.deepEqual(await sendRegistrationEmail(previewLead, "confirmation"), {
    providerMessageId: "test-email-2",
  });
  const confirmation = requests[1];
  assert.ok(confirmation);
  assert.deepEqual(confirmation.body.to, [previewLead.values.email]);
  assert.equal(confirmation.body.reply_to, testEnv.CONTACT_EMAIL);
  assert.match(String(confirmation.body.text), /হোয়াটসঅ্যাপ/);

  assert.deepEqual(await sendRegistrationEmail(previewLead, "admin"), {
    errorCode: "resend_rate_limit_exceeded",
    retryAfterSeconds: 45,
  });
  assert.equal(requests[2]?.key, admin.key);
});

test("uses the configured cPanel SMTP host and sends intake data to the support inbox", async (t) => {
  const env = {
    EMAIL_PROVIDER: "namecheap",
    SMTP_HOST: "server.example.test",
    SMTP_PORT: "",
    SMTP_USER: "updates@example.com",
    SMTP_PASS: "fixture-password",
    FROM_EMAIL: "",
    ADMIN_EMAIL: "",
  };
  const original = Object.fromEntries(
    Object.keys(env).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const settings = emailSettings();
  assert.equal(settings?.provider, "namecheap");
  assert.equal(settings.smtp.port, 465);
  assert.equal(settings.smtp.secure, true);
  process.env.SMTP_PORT = "587";
  let closed = 0;
  let attempt = 0;
  t.mock.method(
    nodemailer,
    "createTransport",
    (options: Record<string, unknown>) => {
      assert.equal(options.host, env.SMTP_HOST);
      assert.equal(options.port, 587);
      assert.equal(options.secure, false);
      assert.equal(options.requireTLS, true);
      return {
        close: () => closed++,
        sendMail: async (message: Record<string, unknown>) => {
          assert.equal(message.from, `Atomy Bangladesh <${env.SMTP_USER}>`);
          assert.deepEqual(message.to, ["support@atomydiamonds.com"]);
          assert.equal(message.replyTo, previewLead.values.email);
          assert.match(String(message.html), /New pre-launch registration/);
          if (++attempt === 2) throw { responseCode: 451 };
          return { accepted: message.to, messageId: message.messageId };
        },
      };
    },
  );

  assert.deepEqual(await sendRegistrationEmail(previewLead, "admin"), {
    providerMessageId: `<atomy.admin.${previewLead.id}@example.com>`,
  });
  assert.deepEqual(await sendRegistrationEmail(previewLead, "admin"), {
    errorCode: "smtp_451",
  });
  assert.equal(closed, 2);
});
