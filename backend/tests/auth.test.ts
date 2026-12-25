import { describe, expect, it } from "vitest";
import {
  hashPassword,
  userRepository,
  verifyPassword,
} from "../src/repositories/user-repository.js";
import { generateToken, verifyToken } from "../src/lib/auth/session.js";

describe("User & Auth Management", () => {
  it("mã hoá và kiểm tra mật khẩu chính xác", async () => {
    const rawPass = "matkhau123";
    const hashed = await hashPassword(rawPass);
    expect(hashed).toMatch(/^scrypt\$/);
    expect(await verifyPassword(rawPass, hashed)).toBe(true);
    expect(await verifyPassword("matkhausai", hashed)).toBe(false);
  });

  it("tạo và xác thực JWT session token cho cả CUSTOMER và ADMIN", () => {
    const customerToken = generateToken({
      userId: "usr_cust_1",
      name: "Khách hàng A",
      email: "khacha@gmail.com",
      role: "CUSTOMER",
    });
    const customerSession = verifyToken(customerToken);
    expect(customerSession).not.toBeNull();
    expect(customerSession?.role).toBe("CUSTOMER");
    expect(customerSession?.email).toBe("khacha@gmail.com");

    const adminToken = generateToken({
      userId: "usr_admin_1",
      name: "Quản trị viên",
      email: "admin@gingerspark.vn",
      role: "ADMIN",
    });
    const adminSession = verifyToken(adminToken);
    expect(adminSession).not.toBeNull();
    expect(adminSession?.role).toBe("ADMIN");
  });

  it("cho phép đăng ký và cập nhật hồ sơ khách hàng trong repository", async () => {
    const testEmail = `user_${Date.now()}@example.com`;
    const user = await userRepository.create({
      name: "Trần Văn Khách",
      email: testEmail,
      phone: "0933445566",
      passwordHash: await hashPassword("123456"),
      role: "CUSTOMER",
    });

    expect(user.id).toBeDefined();
    expect(user.role).toBe("CUSTOMER");

    const updated = await userRepository.updateProfile(user.id, {
      name: "Trần Văn Khách (Vip)",
      address: {
        line1: "123 Đường 3/2",
        ward: "Phường 10",
        district: "Quận 10",
        province: "TP. Hồ Chí Minh",
      },
    });

    expect(updated?.name).toBe("Trần Văn Khách (Vip)");
    expect(updated?.address?.district).toBe("Quận 10");
  });

  it("tự động tạo hoặc đăng nhập tài khoản từ Google Auth profile", async () => {
    const googleEmail = `google_${Date.now()}@gmail.com`;
    const user = await userRepository.create({
      name: "Google User Test",
      email: googleEmail,
      passwordHash: await hashPassword("google-oauth-random-hash"),
      role: "CUSTOMER",
    });

    expect(user.email).toBe(googleEmail);
    expect(user.role).toBe("CUSTOMER");

    const found = await userRepository.findByEmail(googleEmail);
    expect(found).not.toBeNull();
    expect(found?.name).toBe("Google User Test");
  });
});
