import { describe, expect, it } from "vitest";
import {
  generateSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
} from "../src/lib/auth/admin-auth.js";
import { orderService } from "../src/services/order-service.js";

describe("admin auth & management", () => {
  it("xác thực tài khoản admin hợp lệ và từ chối tài khoản sai", () => {
    expect(verifyAdminCredentials("test-admin", "test-admin-password-2026")).toBe(true);
    expect(verifyAdminCredentials("test-admin@example.com", "test-admin-password-2026")).toBe(true);
    expect(verifyAdminCredentials("test-admin", "wrongpassword")).toBe(false);
    expect(verifyAdminCredentials("hacker", "test-admin-password-2026")).toBe(false);
  });

  it("tạo và xác thực session token an toàn", () => {
    const token = generateSessionToken();
    expect(verifySessionToken(token)).toBe(true);
    expect(verifySessionToken("invalid.token.signature")).toBe(false);
    expect(verifySessionToken(null)).toBe(false);
  });

  it("liệt kê và cập nhật trạng thái đơn hàng trong repository", async () => {
    const orders = await orderService.listOrders();
    expect(Array.isArray(orders)).toBe(true);
    expect(orders.length).toBeGreaterThan(0);

    const firstCode = orders[0].orderCode;
    await orderService.updateOrderStatus(firstCode, "PREPARING");
    const updated = await orderService.updateOrderStatus(
      firstCode,
      "SHIPPING",
      "PAID",
    );
    expect(updated?.status).toBe("SHIPPING");
    expect(updated?.paymentStatus).toBe("PAID");
  });
});
