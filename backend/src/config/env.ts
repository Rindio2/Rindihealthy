import { z } from "zod";

const nodeEnv = process.env.NODE_ENV ?? "development";
const isTest = nodeEnv === "test";
const isVercel = process.env.VERCEL === "1";

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().trim().min(1).default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(5001),
  DATABASE_URL: z.string().trim().optional(),
  DATA_STORE: z.enum(["memory", "mongodb"]).optional(),
  ALLOW_MEMORY_STORE: z.enum(["true", "false"]).optional(),
  CORS_ORIGIN: z.string().trim().optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  ADMIN_USERNAME: z.string().trim().min(3).max(100).optional(),
  ADMIN_PASSWORD: z.string().max(200).optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  GOOGLE_CLIENT_ID: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().trim().min(10).optional(),
  ),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),
  BODY_LIMIT: z.string().regex(/^\d+(kb|mb)$/i).default("100kb"),
  UPLOAD_DIR: z
    .string()
    .trim()
    .min(1)
    .default(isVercel ? "/tmp/uploads" : "uploads"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().min(100_000).max(10_000_000).default(5_242_880),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(60_000).default(10_000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

const parsed = rawEnvSchema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Cấu hình môi trường backend không hợp lệ: ${details}`);
}

const raw = parsed.data;
const dataStore = raw.DATA_STORE ?? (isTest ? "memory" : "mongodb");
const sessionSecret = raw.SESSION_SECRET;
const adminUsername = raw.ADMIN_USERNAME;
const adminPassword = raw.ADMIN_PASSWORD;
const adminEmail = raw.ADMIN_EMAIL;
const vercelOrigins = isVercel
  ? [
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_BRANCH_URL,
    ]
      .map((host) => host?.trim())
      .filter((host): host is string => Boolean(host))
      .map((host) =>
        host.startsWith("http://") || host.startsWith("https://")
          ? host
          : `https://${host}`,
      )
      .map((origin) => origin.replace(/\/$/, ""))
  : [];
const corsOrigins = [
  ...new Set([
    ...(raw.CORS_ORIGIN ?? "")
      .split(",")
      .map((origin) => origin.trim().replace(/\/$/, ""))
      .filter(Boolean),
    ...vercelOrigins,
  ]),
];

const configurationErrors: string[] = [];
if (dataStore === "mongodb" && !raw.DATABASE_URL) {
  configurationErrors.push("DATABASE_URL là bắt buộc khi DATA_STORE=mongodb");
}
if (
  dataStore === "mongodb" &&
  raw.DATABASE_URL &&
  !/^mongodb(?:\+srv)?:\/\//i.test(raw.DATABASE_URL)
) {
  configurationErrors.push("DATABASE_URL phải là URL MongoDB (mongodb:// hoặc mongodb+srv://)");
}
if (!sessionSecret) {
  configurationErrors.push("SESSION_SECRET là bắt buộc và phải có ít nhất 32 ký tự");
}
if (raw.NODE_ENV === "production" && corsOrigins.length === 0) {
  configurationErrors.push("CORS_ORIGIN là bắt buộc trong production");
}
const allowMemoryInProduction =
  dataStore === "memory" && (isVercel || raw.ALLOW_MEMORY_STORE === "true");
if (raw.NODE_ENV === "production" && dataStore !== "mongodb" && !allowMemoryInProduction) {
  configurationErrors.push("production bắt buộc dùng DATA_STORE=mongodb");
}
if (raw.NODE_ENV === "production" && adminPassword && adminPassword.length < 12) {
  configurationErrors.push("ADMIN_PASSWORD phải có ít nhất 12 ký tự trong production");
}
if (
  raw.NODE_ENV === "production" &&
  (!adminUsername || !adminPassword || !adminEmail)
) {
  configurationErrors.push("ADMIN_USERNAME, ADMIN_EMAIL và ADMIN_PASSWORD là bắt buộc trong production");
}
if (raw.NODE_ENV === "production") {
  const placeholderValues = [
    raw.DATABASE_URL,
    sessionSecret,
    adminUsername,
    adminPassword,
    raw.GOOGLE_CLIENT_ID,
  ].filter((value): value is string => Boolean(value));
  if (placeholderValues.some((value) => /replace-with|generate-a-/i.test(value))) {
    configurationErrors.push("cấu hình production vẫn còn giá trị placeholder");
  }
  if (sessionSecret && adminPassword && sessionSecret === adminPassword) {
    configurationErrors.push("SESSION_SECRET không được trùng ADMIN_PASSWORD");
  }
}

for (const origin of corsOrigins) {
  try {
    const url = new URL(origin);
    if (!/^https?:$/.test(url.protocol) || url.origin !== origin) {
      throw new Error("origin must not include a path");
    }
    if (raw.NODE_ENV === "production" && url.protocol !== "https:") {
      configurationErrors.push(`CORS_ORIGIN production phải dùng HTTPS: ${origin}`);
    }
  } catch {
    configurationErrors.push(`CORS_ORIGIN không hợp lệ: ${origin}`);
  }
}

if (configurationErrors.length > 0) {
  throw new Error(`Thiếu cấu hình backend: ${configurationErrors.join("; ")}`);
}

export const env = Object.freeze({
  ...raw,
  NODE_ENV: raw.NODE_ENV,
  IS_PRODUCTION: raw.NODE_ENV === "production",
  DATA_STORE: dataStore,
  SESSION_SECRET: sessionSecret as string,
  ADMIN_USERNAME: adminUsername,
  ADMIN_PASSWORD: adminPassword,
  ADMIN_EMAIL: adminEmail,
  CORS_ORIGINS: corsOrigins,
});
