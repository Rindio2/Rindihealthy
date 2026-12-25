export type UserRole = "ADMIN" | "CUSTOMER";

export type UserAddress = {
  line1: string;
  ward: string;
  district: string;
  province: string;
  note?: string;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  address?: UserAddress;
  createdAt: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: UserAddress;
};

export type LoginInput = {
  emailOrUsername: string;
  password: string;
};
