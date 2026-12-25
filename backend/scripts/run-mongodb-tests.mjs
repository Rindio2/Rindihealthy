import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const backendDirectory = fileURLToPath(new URL("../", import.meta.url));
const databaseUrl =
  process.env.MONGODB_TEST_URL ??
  "mongodb://127.0.0.1:27017/healthy_test?directConnection=true";
const parsedUrl = new URL(databaseUrl);
const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ""));

if (!databaseName.endsWith("_test")) {
  throw new Error("MONGODB_TEST_URL phải trỏ đến database có hậu tố _test để tránh xóa nhầm dữ liệu.");
}

const executable = "npx";
const environment = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  MONGODB_TEST_URL: databaseUrl,
};

const steps = [
  ["tsx", "database/provision.ts"],
  ["tsx", "database/seed.ts"],
  ["tsx", "database/seed.ts"],
  ["vitest", "run", "--config", "vitest.mongodb.config.ts"],
];

for (const args of steps) {
  const result = spawnSync(executable, args, {
    cwd: backendDirectory,
    env: environment,
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
