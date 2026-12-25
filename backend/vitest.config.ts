import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const dir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: dir,
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      DATA_STORE: "memory",
      CORS_ORIGIN: "http://localhost:3000",
      SESSION_SECRET: "test-only-session-secret-at-least-32-characters",
      ADMIN_USERNAME: "test-admin",
      ADMIN_EMAIL: "test-admin@example.com",
      ADMIN_PASSWORD: "test-admin-password-2026",
      GOOGLE_CLIENT_ID: "test-google-client-id.apps.googleusercontent.com",
      UPLOAD_DIR: ".test-uploads",
      UPLOAD_MAX_BYTES: "5242880",
    },
  },
});
