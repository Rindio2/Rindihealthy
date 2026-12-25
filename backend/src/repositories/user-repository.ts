import crypto from "node:crypto";
import type { Collection, UpdateFilter } from "mongodb";
import { getDatabase, usesMongoDb } from "../database/client.js";
import type { User, UserProfile } from "../types/user.js";

const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_MAXMEM = 32 * 1024 * 1024;

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const hash = await scryptAsync(password, salt, SCRYPT_KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    hash.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  try {
    if (storedHash.startsWith("scrypt$")) {
      const [algorithm, n, r, p, salt, expected] = storedHash.split("$");
      if (algorithm !== "scrypt" || !n || !r || !p || !salt || !expected) return false;
      const nVal = Number(n);
      const rVal = Number(r);
      const pVal = Number(p);
      if (
        !Number.isInteger(nVal) ||
        nVal < 16_384 ||
        nVal > 65_536 ||
        (nVal & (nVal - 1)) !== 0 ||
        !Number.isInteger(rVal) ||
        rVal < 8 ||
        rVal > 16 ||
        !Number.isInteger(pVal) ||
        pVal < 1 ||
        pVal > 4
      ) {
        return false;
      }
      const expectedBuffer = Buffer.from(expected, "base64url");
      const actual = await scryptAsync(
        password,
        Buffer.from(salt, "base64url"),
        expectedBuffer.length,
        {
          N: nVal,
          r: rVal,
          p: pVal,
          maxmem: SCRYPT_MAXMEM,
        },
      );
      return actual.length === expectedBuffer.length && crypto.timingSafeEqual(actual, expectedBuffer);
    }

    return false;
  } catch {
    return false;
  }
}

export function toProfile(user: User): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    createdAt: user.createdAt,
  };
}

type CreateUserInput = {
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  role?: "ADMIN" | "CUSTOMER";
  address?: User["address"];
};

interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByPhone(phone: string): Promise<User | null>;
  findByEmailOrUsername(identifier: string): Promise<User | null>;
  create(data: CreateUserInput): Promise<User>;
  updateProfile(
    id: string,
    updates: Partial<Pick<User, "name" | "phone" | "address">>,
  ): Promise<User | null>;
  listUsers(): Promise<User[]>;
}

const globalUsers = globalThis as typeof globalThis & {
  __gingerSparkUsers?: Map<string, User>;
};

if (!globalUsers.__gingerSparkUsers) {
  globalUsers.__gingerSparkUsers = new Map();
}

class MemoryUserRepository implements UserRepository {
  private readonly store = globalUsers.__gingerSparkUsers!;

  async findById(id: string) {
    return this.store.get(id) ?? null;
  }

  async findByEmail(email: string) {
    const normalized = email.trim().toLowerCase();
    return [...this.store.values()].find((user) => user.email.toLowerCase() === normalized) ?? null;
  }

  async findByPhone(phone: string) {
    const normalized = phone.trim();
    return [...this.store.values()].find((user) => user.phone === normalized) ?? null;
  }

  async findByEmailOrUsername(identifier: string) {
    return (await this.findByEmail(identifier)) ?? this.findByPhone(identifier);
  }

  async create(data: CreateUserInput) {
    const now = new Date().toISOString();
    const user: User = {
      id: `usr_${crypto.randomUUID()}`,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone?.trim() || undefined,
      passwordHash: data.passwordHash,
      role: data.role ?? "CUSTOMER",
      address: data.address ? structuredClone(data.address) : undefined,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(user.id, user);
    return structuredClone(user);
  }

  async updateProfile(
    id: string,
    updates: Partial<Pick<User, "name" | "phone" | "address">>,
  ) {
    const existing = this.store.get(id);
    if (!existing) return null;
    const updated: User = {
      ...existing,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.phone !== undefined ? { phone: updates.phone.trim() || undefined } : {}),
      ...(updates.address !== undefined ? { address: structuredClone(updates.address) } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return structuredClone(updated);
  }

  async listUsers() {
    return [...this.store.values()].map((user) => structuredClone(user));
  }
}

type MongoUserDocument = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  role: User["role"];
  address?: User["address"];
  createdAt: Date;
  updatedAt: Date;
};

function userCollection(): Collection<MongoUserDocument> {
  return getDatabase().collection<MongoUserDocument>("User");
}

function mapMongoUser(user: MongoUserDocument): User {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    ...(user.phone ? { phone: user.phone } : {}),
    ...(user.passwordHash ? { passwordHash: user.passwordHash } : {}),
    role: user.role,
    ...(user.address ? { address: user.address } : {}),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class MongoUserRepository implements UserRepository {
  async findById(id: string) {
    const user = await userCollection().findOne({ _id: id });
    return user ? mapMongoUser(user) : null;
  }

  async findByEmail(email: string) {
    const user = await userCollection().findOne({ email: email.trim().toLowerCase() });
    return user ? mapMongoUser(user) : null;
  }

  async findByPhone(phone: string) {
    const user = await userCollection().findOne({ phone: phone.trim() });
    return user ? mapMongoUser(user) : null;
  }

  async findByEmailOrUsername(identifier: string) {
    const value = identifier.trim();
    return value.includes("@") ? this.findByEmail(value) : this.findByPhone(value);
  }

  async create(data: CreateUserInput) {
    const phone = data.phone?.trim() || undefined;
    const now = new Date();
    const user: MongoUserDocument = {
      _id: `usr_${crypto.randomUUID()}`,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      ...(phone ? { phone } : {}),
      ...(data.passwordHash ? { passwordHash: data.passwordHash } : {}),
      role: data.role ?? "CUSTOMER",
      ...(data.address ? { address: structuredClone(data.address) } : {}),
      createdAt: now,
      updatedAt: now,
    };
    await userCollection().insertOne(user);
    return mapMongoUser(user);
  }

  async updateProfile(
    id: string,
    updates: Partial<Pick<User, "name" | "phone" | "address">>,
  ) {
    const setFields: Partial<MongoUserDocument> & { updatedAt: Date } = {
      updatedAt: new Date(),
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.address !== undefined
        ? { address: structuredClone(updates.address) }
        : {}),
    };
    const unsetFields: { phone?: "" } = {};
    if (updates.phone !== undefined) {
      const phone = updates.phone.trim();
      if (phone) setFields.phone = phone;
      else unsetFields.phone = "";
    }

    const update: UpdateFilter<MongoUserDocument> = {
      $set: setFields,
      ...(unsetFields.phone !== undefined ? { $unset: unsetFields } : {}),
    };
    const user = await userCollection().findOneAndUpdate(
      { _id: id },
      update,
      { returnDocument: "after" },
    );
    return user ? mapMongoUser(user) : null;
  }

  async listUsers() {
    const users = await userCollection().find().sort({ createdAt: -1 }).toArray();
    return users.map(mapMongoUser);
  }
}

export const userRepository: UserRepository = usesMongoDb
  ? new MongoUserRepository()
  : new MemoryUserRepository();
