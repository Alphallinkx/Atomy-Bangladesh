import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { createConnection } from "mysql2/promise";
import sharp from "sharp";

import { GET as getMedia } from "@/app/api/media/[id]/route";
import { GET as getAdmin } from "@/lib/server/admin-route";
import {
  deleteMedia,
  listMedia,
  loadCms,
  saveImages,
  saveSeo,
  saveText,
  updateMedia,
  uploadMedia,
} from "@/lib/server/cms-store";
import { closeDatabase, db } from "@/lib/server/database";
import { mysqlSettings } from "@/lib/server/database-settings";
import { previewLead } from "@/lib/server/email-content";
import {
  claimDeliveries,
  completeDelivery,
  saveLead,
} from "@/lib/server/lead-store";
import { pruneExpiredRateLimits, scopedLimit } from "@/lib/server/services";

test("fresh MySQL deployment supports leads, delivery, CMS, and media", async (t) => {
  t.after(closeDatabase);
  const host = process.env.ATOMY_TEST_DB_HOST;
  const user = process.env.ATOMY_TEST_DB_USER;
  const database = process.env.ATOMY_TEST_DB_NAME;
  assert.ok(
    host && user && database,
    "Set ATOMY_TEST_DB_HOST, ATOMY_TEST_DB_USER, and ATOMY_TEST_DB_NAME for a disposable local MySQL database",
  );
  assert.ok(["localhost", "127.0.0.1"].includes(host));
  assert.equal(database, "atomy_test");
  const env = {
    NODE_ENV: "test",
    DB_HOST: host,
    DB_PORT: process.env.ATOMY_TEST_DB_PORT,
    DB_USER: user,
    DB_PASSWORD: process.env.ATOMY_TEST_DB_PASSWORD,
    DB_NAME: database,
    DB_SERVER_PUBLIC_KEY: process.env.DB_SERVER_PUBLIC_KEY,
    RATE_LIMIT_SALT: "a".repeat(32),
  } as const;
  t.mock.property(process, "env", env);

  const settings = mysqlSettings(env);
  assert.ok(settings);
  const bootstrap = await createConnection({
    ...settings,
    multipleStatements: true,
  });
  try {
    const [existing] = await bootstrap.query("SHOW FULL TABLES");
    assert.deepEqual(existing, [], "Use a fresh, empty atomy_test database");
    const schema = await readFile("database/schema.sql", "utf8");
    await bootstrap.query(schema);
    await bootstrap.query(schema);
  } finally {
    await bootstrap.end();
  }

  const lead = { ...previewLead, id: randomUUID() };
  const other = { ...lead, id: randomUUID() };
  const results = await Promise.all([
    saveLead(lead, ["admin", "confirmation"]),
    saveLead(other, ["admin", "confirmation"]),
  ]);
  assert.deepEqual([...results].sort(), ["duplicate", "inserted"]);
  const saved = results[0] === "inserted" ? lead : other;
  assert.equal(await saveLead(saved, ["admin", "confirmation"]), "replayed");
  const jobs = (
    await Promise.all([
      claimDeliveries(saved.id, 1),
      claimDeliveries(saved.id, 1),
    ])
  ).flat();
  jobs.push(...(await claimDeliveries(saved.id, 2)));
  assert.deepEqual(jobs.map(({ channel }) => channel).sort(), [
    "admin",
    "confirmation",
  ]);
  assert.ok(
    jobs.every((job) => job.attempts === 1 && job.lead.id === saved.id),
  );
  await completeDelivery(jobs[0]!, { providerMessageId: "fixture-accepted" });
  await completeDelivery(jobs[1]!, { errorCode: "fixture-retry" });
  assert.deepEqual(await claimDeliveries(saved.id, 2), []);
  const sql = db();
  await sql`UPDATE lead_deliveries SET available_at = UTC_TIMESTAMP(3)
    WHERE lead_id = ${saved.id} AND channel = ${jobs[1]!.channel}`;
  const [retried] = await claimDeliveries(saved.id, 2);
  assert.equal(retried?.attempts, 2);
  await completeDelivery(jobs[1]!, {
    providerMessageId: "fixture-stale-lease",
  });
  await completeDelivery(retried!, { providerMessageId: "fixture-retried" });
  const finished = await sql`SELECT provider_message_id FROM lead_deliveries
    WHERE lead_id = ${saved.id} AND delivered_at IS NOT NULL ORDER BY provider_message_id`;
  assert.deepEqual(
    finished.map((row) => row.provider_message_id),
    ["fixture-accepted", "fixture-retried"],
  );

  const password = randomUUID();
  const verifier = spawnSync(
    process.execPath,
    ["scripts/hash-admin-password.mjs"],
    {
      input: password,
      encoding: "utf8",
    },
  );
  assert.equal(verifier.status, 0);
  Object.assign(process.env, {
    ADMIN_ENABLED: "true",
    ADMIN_PASSWORD_HASH: verifier.stdout.trim(),
  });
  const requests = await Promise.all(
    Array.from({ length: 12 }, () => scopedLimit("registration", "192.0.2.1")),
  );
  assert.equal(requests.filter(Boolean).length, 5);
  assert.equal(await scopedLimit("registration", "192.0.2.1"), false);
  assert.equal(await scopedLimit("registration", "192.0.2.2"), true);
  await sql`UPDATE request_rate_limits SET hits = JSON_ARRAY(), expires_at = 0`;
  assert.equal(await scopedLimit("registration", "192.0.2.1"), true);
  await pruneExpiredRateLimits();
  assert.equal((await sql`SELECT id FROM request_rate_limits`).length, 1);
  const admin = (query: string) =>
    getAdmin(
      new Request(`http://localhost/atomyadmin?${query}`, {
        headers: {
          Authorization: `Basic ${Buffer.from(`admin:${password}`).toString("base64")}`,
        },
      }),
    );
  const found = await admin(
    "tab=leads&city=dhaka&interest=both&from=2026-11-24&to=2026-11-24",
  );
  assert.equal(found.status, 200);
  assert.ok((await found.text()).includes(saved.values.name));
  const absent = await admin("tab=leads&city=chattogram");
  assert.equal(absent.status, 200);
  assert.ok(!(await absent.text()).includes(saved.values.name));
  const exported = await admin("tab=leads&format=csv");
  assert.match(exported.headers.get("content-type") ?? "", /text\/csv/);
  assert.ok((await exported.text()).includes(saved.values.name));
  const details = await admin(`tab=leads&view=${saved.id}`);
  assert.equal(details.status, 200);
  assert.match(await details.text(), /fixture-retried/);

  await saveText("bn", { "hero.title": "বাংলাদেশ ✨" });
  assert.equal((await loadCms("bn")).text["hero.title"], "বাংলাদেশ ✨");
  assert.equal((await loadCms("en")).text["hero.title"], undefined);
  await saveText("bn", { "hero.title": "" });
  assert.equal((await loadCms("bn")).text["hero.title"], undefined);

  const png = await sharp({
    create: {
      width: 2,
      height: 2,
      channels: 3,
      background: "#125fa0",
    },
  })
    .png()
    .toBuffer();
  await uploadMedia(
    new File([new Uint8Array(png)], "fixture.png"),
    "A preview",
  );
  const [asset] = await listMedia();
  assert.ok(asset);
  const media = (id: string) =>
    getMedia(new Request(`http://localhost/api/media/${id}`), {
      params: Promise.resolve({ id }),
    });
  const image = await media(asset.id);
  assert.equal(image.status, 200);
  assert.equal(
    (await sharp(Buffer.from(await image.arrayBuffer())).metadata()).format,
    "webp",
  );
  await updateMedia(asset.id, "বাংলাদেশ", "renamed.webp");
  await saveSeo("en", "home", { title: "Fixture", additional: {} }, asset.id);
  assert.equal((await loadCms("en")).seo.home?.image?.alt, "বাংলাদেশ");
  assert.equal((await loadCms("en")).seo.home?.settings.title, "Fixture");
  assert.equal((await media(asset.id)).status, 200);
  await saveSeo("en", "home", { additional: {} }, "");
  await saveImages({ hero: asset.id });
  assert.equal((await loadCms("en")).images.hero?.filename, "renamed.webp");
  await assert.rejects(deleteMedia(asset.id), {
    code: "ER_ROW_IS_REFERENCED_2",
  });
  await saveImages({ hero: "" });
  await deleteMedia(asset.id);
  assert.equal((await media(asset.id)).status, 404);
  assert.deepEqual(await listMedia(), []);
});
