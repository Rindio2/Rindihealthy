import { MongoClient, type Db } from "mongodb";
import { env } from "../config/env.js";
import { log } from "../lib/logger.js";

const globalDatabase = globalThis as typeof globalThis & {
  __gingerSparkMongoClient?: MongoClient;
};

export const usesMongoDb = env.DATA_STORE === "mongodb";

const mongoClient = usesMongoDb
  ? globalDatabase.__gingerSparkMongoClient ??
    new MongoClient(env.DATABASE_URL!, {
      appName: "rindi-healthy-backend",
      serverSelectionTimeoutMS: 5_000,
      connectTimeoutMS: 5_000,
      socketTimeoutMS: 30_000,
      maxPoolSize: 20,
      minPoolSize: 2,
      maxIdleTimeMS: 60_000,
    })
  : null;

if (usesMongoDb && env.NODE_ENV !== "production") {
  globalDatabase.__gingerSparkMongoClient = mongoClient!;
}

export function getDatabase(): Db {
  if (!mongoClient) {
    throw new Error("MongoDB không được bật trong profile hiện tại.");
  }
  return mongoClient.db();
}

export async function checkDatabaseReadiness() {
  if (!mongoClient) return;
  await mongoClient.connect();
  await getDatabase().command({ ping: 1 });
}

export async function disconnectDatabase() {
  if (!mongoClient) return;
  await mongoClient.close();
  log("info", "database_disconnected");
}
