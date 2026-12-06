import { execFile } from "node:child_process";
import { access, cp, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { build as bundle } from "esbuild";

const build = fileURLToPath(new URL("../.next", import.meta.url));
const standalone = join(build, "standalone");
const archive = join(
  build,
  `atomy-stellar-${process.platform}-${process.arch}.tar.gz`,
);

await Promise.all(
  ["server.js", ".next/BUILD_ID", ".next/static", "public", "node_modules"].map(
    (entry) => access(join(standalone, entry)),
  ),
);

const work = await mkdtemp(join(build, "stellar-"));
const app = join(work, "app");
try {
  await cp(standalone, join(app, "release"), {
    recursive: true,
    verbatimSymlinks: true,
    filter: (path) =>
      !basename(path).startsWith(".env") &&
      basename(path) !== ".DS_Store" &&
      !/^sharp-(?:libvips-)?(?:darwin|linux|win32)/.test(basename(path)) &&
      path !== join(standalone, ".next", "cache"),
  });
  // Next's tracer can omit the WASM payload used by the upload processor.
  for (const name of ["@img/sharp-wasm32", "@emnapi/runtime", "tslib"]) {
    await cp(
      join(dirname(build), "node_modules", name),
      join(app, "release", "node_modules", name),
      { recursive: true },
    );
  }
  await bundle({
    absWorkingDir: dirname(build),
    entryPoints: ["scripts/run-stellar-delivery.ts"],
    outfile: join(app, "release", "delivery-worker.cjs"),
    bundle: true,
    platform: "node",
    target: "node24",
    format: "cjs",
    external: ["react", "react-dom"],
    banner: { js: 'process.env.NODE_ENV = "production";' },
    plugins: [
      {
        name: "server-only-entry",
        setup(builder) {
          builder.onResolve({ filter: /^server-only$/ }, () => ({
            path: "server-only",
            namespace: "server-only-entry",
          }));
          builder.onLoad(
            { filter: /.*/, namespace: "server-only-entry" },
            () => ({
              contents: "",
            }),
          );
        },
      },
    ],
  });
  // Keep cPanel's app root available for the Node.js Selector.
  await writeFile(
    join(app, "server.js"),
    [
      'const { readFileSync } = require("node:fs");',
      'const { join } = require("node:path");',
      "try {",
      '  process.env.ATOMY_RELEASE_ID = readFileSync(join(__dirname, "release", ".release-id"), "utf8").trim();',
      "} catch (error) {",
      '  if (error.code !== "ENOENT") throw error;',
      "}",
      'require("./release/server.js");',
      "",
    ].join("\n"),
  );
  await writeFile(
    join(app, "package.json"),
    JSON.stringify(
      {
        name: "atomy-stellar",
        private: true,
        scripts: { start: "node server.js" },
      },
      null,
      2,
    ) + "\n",
  );
  const packaged = join(work, basename(archive));
  await promisify(execFile)("tar", ["-czf", packaged, "-C", app, "."], {
    env: { ...process.env, COPYFILE_DISABLE: "1" },
  });
  await rename(packaged, archive);
  console.log(`Created ${relative(dirname(build), archive)}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
