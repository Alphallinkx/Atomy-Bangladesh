import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = ".next/static/chunks";
const files = (await readdir(root, { recursive: true })).filter((file) =>
  file.endsWith(".js"),
);
const bundles = await Promise.all(
  files.map(async (file) => {
    const chunk = await readFile(join(root, file));
    return {
      file,
      bytes: chunk.byteLength,
      gzipBytes: gzipSync(chunk).byteLength,
    };
  }),
);
bundles.sort((a, b) => b.bytes - a.bytes);
const total = bundles.reduce((sum, chunk) => sum + chunk.bytes, 0);
process.stdout.write(
  `${JSON.stringify({ total, chunks: bundles.slice(0, 10) }, null, 2)}\n`,
);
