import assert from "node:assert/strict";
import test from "node:test";

import { districtOptions } from "@/config/locations";
import { confirmationCopy, confirmationText } from "@/emails/LeadConfirmation";
import { normalizePhone } from "@/features/registration/registration-fields";
import { submissionSchema } from "@/features/registration/registration-schema";
import {
  adminText,
  emailGroups,
  previewLead,
} from "@/lib/server/email-content";

import { countries, fakeInput } from "./test-data";

test("normalizes each supported Bangladesh prefix, punctuation, and Bangla numerals", () => {
  for (const example of [
    "01712345678",
    "1712345678",
    "+880 1712-345678",
    "8801712345678",
    "008801712345678",
    "০১৭১২৩৪৫৬৭৮",
  ]) {
    assert.equal(normalizePhone(example), "+8801712345678");
  }
  for (const invalid of [
    "01212345678",
    "0171234567",
    "017123456789",
    "+1 712 345 6789",
    "0171234567a",
    "001712345678",
  ]) {
    assert.equal(normalizePhone(invalid), null);
  }
  for (const prefix of ["13", "14", "15", "16", "17", "18", "19"])
    assert.ok(normalizePhone(prefix + "00000000"));
});

test("validates optional email, alternate city and explicit consent", () => {
  assert.ok(submissionSchema.safeParse(fakeInput()).success);
  assert.ok(
    submissionSchema.safeParse(
      fakeInput({ city: "other", cityOther: "Sylhet Sadar" }),
    ).success,
  );
  assert.ok(!submissionSchema.safeParse(fakeInput({ city: "other" })).success);
  assert.ok(
    !submissionSchema.safeParse(fakeInput({ email: "example.com" })).success,
  );
  assert.ok(!submissionSchema.safeParse(fakeInput({ consent: false })).success);
  assert.ok(
    !submissionSchema.safeParse(fakeInput({ country: "INVALID" })).success,
  );
  assert.ok(
    !submissionSchema.safeParse(fakeInput({ city: "__proto__" })).success,
  );
});

test("preserves normalized values and minimizes tracking URLs", () => {
  const input = fakeInput({ mobile: "০১৭১২৩৪৫৬৭৮" });
  input.metadata.landingUrl = "https://example.com/en?email=private#register";
  input.metadata.referrer = "javascript:alert(1)";
  const data = submissionSchema.parse(input);
  assert.equal(data.values.mobile, "+8801712345678");
  assert.equal(data.values.whatsapp, data.values.mobile);
  assert.equal(data.values.sameAsMobile, true);
  assert.equal(data.metadata.landingUrl, "https://example.com/en");
  assert.equal(data.metadata.referrer, "");
  assert.equal(data.metadata.campaign.utm_source, "facebook");
});

test("provides 64 bilingual districts and defaults country choices to Bangladesh", () => {
  assert.equal(districtOptions("en").length, 64);
  assert.equal(countries[0]?.value, "BD");
  assert.equal(
    districtOptions("bn").find(({ value }) => value === "dhaka")?.label,
    "ঢাকা",
  );
});

test("renders grouped administrator and localized confirmation text", () => {
  assert.deepEqual(
    emailGroups(previewLead).map(({ title }) => title),
    ["Contact", "Location", "Preferences", "Tracking"],
  );
  assert.match(adminText(previewLead), /https:\/\/wa.me\/8801700000000/);
  assert.match(adminText(previewLead), /Other city entered: —/);
  assert.match(adminText(previewLead), /Registered \(Asia\/Dhaka\)/);
  assert.match(confirmationCopy("en").subject, /Atomy Bangladesh/);
  assert.match(confirmationText("আয়েশা", "bn"), /হোয়াটসঅ্যাপ/);
});
