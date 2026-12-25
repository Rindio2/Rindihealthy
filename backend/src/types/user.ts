export type UserRole = "ADMIN" | "CUSTOMER";

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  role: UserRole;
  address?: {
    line1: string;
    ward: string;
    district: string;
    province: string;
    note?: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  address?: {
    line1: string;
    ward: string;
    district: string;
    province: string;
    note?: string;
  };
  createdAt: string;
};

export type AuthTokenPayload = {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  timestamp: number;
  expiresAt: number;
};
