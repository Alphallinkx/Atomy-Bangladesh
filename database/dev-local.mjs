import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const next = fileURLToPath(
  new URL("../node_modules/next/dist/bin/next", import.meta.url),
);
const preload = new URL("./local-postgres.mjs", import.meta.url);
const nodeOptions = [process.env.NODE_OPTIONS, `--import=${preload.href}`]
  .filter(Boolean)
  .join(" ");

const child = spawn(
  process.execPath,
  [next, "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_OPTIONS: nodeOptions,
      SITE_URL: "http://localhost:3000",
      DATABASE_URL: "postgresql://local:local@db.atomy-local.invalid/atomy",
      ATOMY_LOCAL_POSTGRES: "1",
      DEV_PREVIEW: "1",
    },
  },
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => child.kill(signal));
}
child.once("exit", (code, signal) => {
  process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
});
