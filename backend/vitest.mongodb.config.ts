import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const dir = fileURLToPath(new URL(".", import.meta.url));
const databaseUrl =
  process.env.MONGODB_TEST_URL ??
  "mongodb://127.0.0.1:27017/healthy_test?directConnection=true";

export default defineConfig({
  root: dir,
  test: {
    environment: "node",
    include: ["tests-integration/**/*.test.ts"],
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATA_STORE: "mongodb",
      DATABASE_URL: databaseUrl,
      CORS_ORIGIN: "http://localhost:3000",
      SESSION_SECRET: "mongodb-test-session-secret-at-least-32-characters",
      ADMIN_USERNAME: "test-admin",
      ADMIN_EMAIL: "test-admin@example.com",
      ADMIN_PASSWORD: "test-admin-password-2026",
    },
  },
});
