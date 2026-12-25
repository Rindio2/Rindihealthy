import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../src/index.js";
import { generateToken, USER_SESSION_COOKIE } from "../src/lib/auth/session.js";
import { catalogService } from "../src/services/catalog-service.js";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  await rm(fileURLToPath(new URL("../.test-uploads", import.meta.url)), {
    recursive: true,
    force: true,
  });
});

async function json(response: Response) {
  return response.json() as Promise<{
    ok: boolean;
    data?: Record<string, unknown>;
    error?: { code?: string; message: string };
  }>;
}

describe("API security boundaries", () => {
  it("công khai trạng thái cấu hình Google mà không lộ client ID", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      features?: { googleAuth?: boolean };
      [key: string]: unknown;
    };
    expect(payload.features?.googleAuth).toBe(true);
    expect(JSON.stringify(payload)).not.toContain(
      "test-google-client-id.apps.googleusercontent.com",
    );
  });

  it("admin login chỉ cấp cookie HttpOnly và không trả bearer token", async () => {
    const response = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "test-admin",
        password: "test-admin-password-2026",
      }),
    });
    expect(response.status).toBe(200);
    const payload = await json(response);
    expect(payload.data).not.toHaveProperty("token");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("gs_admin_session=");
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
  });

  it("chỉ admin được tải ảnh sản phẩm hợp lệ và ảnh có thể được đọc công khai", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    );
    const unauthorizedForm = new FormData();
    unauthorizedForm.append("image", new Blob([png], { type: "image/png" }), "bottle.png");
    const unauthorized = await fetch(`${baseUrl}/api/admin/uploads/product-image`, {
      method: "POST",
      body: unauthorizedForm,
    });
    expect(unauthorized.status).toBe(401);

    const login = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "test-admin",
        password: "test-admin-password-2026",
      }),
    });
    const cookie =
      (login.headers.get("set-cookie") ?? "").match(/gs_admin_session=[^;,]+/)?.[0] ?? "";

    const invalidForm = new FormData();
    invalidForm.append(
      "image",
      new Blob(["not-a-real-image"], { type: "image/png" }),
      "fake.png",
    );
    const invalid = await fetch(`${baseUrl}/api/admin/uploads/product-image`, {
      method: "POST",
      headers: { Cookie: cookie },
      body: invalidForm,
    });
    expect(invalid.status).toBe(415);
    expect((await json(invalid)).error?.code).toBe("INVALID_IMAGE");

    const form = new FormData();
    form.append("image", new Blob([png], { type: "image/png" }), "bottle.png");
    const uploaded = await fetch(`${baseUrl}/api/admin/uploads/product-image`, {
      method: "POST",
      headers: { Cookie: cookie },
      body: form,
    });
    expect(uploaded.status).toBe(201);
    const payload = await json(uploaded);
    const url = payload.data?.url;
    expect(url).toMatch(/^\/api\/uploads\/products\/[\w-]+\.png$/);

    const image = await fetch(`${baseUrl}${String(url)}`);
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toContain("image/png");
    expect(Buffer.from(await image.arrayBuffer())).toEqual(png);
  });

  it("không áp giới hạn thử đăng nhập lên các request dashboard đã xác thực", async () => {
    const login = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "test-admin",
        password: "test-admin-password-2026",
      }),
    });
    const cookie =
      (login.headers.get("set-cookie") ?? "").match(
        /gs_admin_session=[^;,]+/,
      )?.[0] ?? "";
    expect(login.status).toBe(200);
    expect(cookie).toContain("gs_admin_session=");

    for (let requestNumber = 0; requestNumber < 25; requestNumber += 1) {
      const response = await fetch(`${baseUrl}/api/admin/me`, {
        headers: { Cookie: cookie },
      });
      expect(response.status).toBe(200);
    }
  });

  it("đăng nhập Google trả JSON và cấp phiên HttpOnly", async () => {
    const nativeFetch = globalThis.fetch;
    const googleRequest = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url.startsWith("https://oauth2.googleapis.com/tokeninfo?id_token=")) {
          return Response.json({
            sub: "google-user-test",
            email: `google_${Date.now()}@example.com`,
            name: "Google Test User",
            email_verified: true,
            aud: "test-google-client-id.apps.googleusercontent.com",
            iss: "https://accounts.google.com",
            exp: String(Math.floor(Date.now() / 1_000) + 3_600),
          });
        }
        return nativeFetch(input, init);
      });

    try {
      const response = await nativeFetch(`${baseUrl}/api/auth/google`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          credential: "test-google-id-token-with-valid-minimum-length",
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
      const payload = await json(response);
      expect(payload.ok).toBe(true);
      const cookie = response.headers.get("set-cookie") ?? "";
      expect(cookie).toContain("gs_session=");
      expect(cookie.toLowerCase()).toContain("httponly");

      const session = await nativeFetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: cookie.match(/gs_session=[^;,]+/)?.[0] ?? "" },
      });
      expect(session.status).toBe(200);
    } finally {
      googleRequest.mockRestore();
    }
  });

  it("từ chối origin không nằm trong allowlist", async () => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "https://attacker.example" },
    });
    expect(response.status).toBe(403);
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("trả 400 cho JSON lỗi và 413 cho body quá giới hạn", async () => {
    const malformed = await fetch(`${baseUrl}/api/pricing`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-json",
    });
    expect(malformed.status).toBe(400);
    expect((await json(malformed)).error?.code).toBe("INVALID_JSON");

    const oversized = await fetch(`${baseUrl}/api/pricing`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ padding: "x".repeat(110 * 1024) }),
    });
    expect(oversized.status).toBe(413);
    expect((await json(oversized)).error?.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("không tin userId từ checkout và bảo vệ PII đơn guest bằng mã + điện thoại", async () => {
    const deliveryDate = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const idempotencyKey = randomUUID();
    const createBody = JSON.stringify({
      checkout: {
        customerName: "Khách Bảo Mật",
        email: "privacy@example.com",
        phone: "0912345678",
        line1: "123 Nguyễn Huệ",
        ward: "Bến Nghé",
        district: "Quận 1",
        province: "TP. Hồ Chí Minh",
        deliveryDate,
        paymentMethod: "COD",
        userId: "attacker-controlled-user-id",
      },
      items: [
        {
          id: "privacy-item",
          productSlug: "original-citrus",
          productName: "Giá giả từ client",
          recipeName: "Công thức riêng",
          ingredientSlugs: [],
          ingredientNames: [],
          spiceLevel: 3,
          sourLevel: 3,
          sweetLevel: 3,
          intensityLevel: 3,
          liquidColor: "#F59E0B",
          bottleCount: 6,
          quantity: 1,
          deliveryType: "ONCE",
          deliveryDate,
          unitPrice: 1,
        },
      ],
    });
    const createResponse = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: createBody,
    });
    expect(createResponse.status).toBe(201);
    const created = (await json(createResponse)).data!;
    expect(created.userId).toBeUndefined();
    expect(created.idempotencyKey).toBeUndefined();
    expect(created.idempotencyHash).toBeUndefined();
    expect((created.items as Array<{ productName: string; unitPrice: number }>)[0].productName).toBe("Original Citrus");
    expect((created.items as Array<{ unitPrice: number }>)[0].unitPrice).toBe(90_000);

    const code = created.orderCode as string;
    const replayResponse = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: createBody,
    });
    expect(replayResponse.status).toBe(201);
    expect((await json(replayResponse)).data?.orderCode).toBe(code);

    const conflictingBody = JSON.parse(createBody) as {
      checkout: { customerName: string };
    };
    conflictingBody.checkout.customerName = "Một khách hàng khác";
    const conflictResponse = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(conflictingBody),
    });
    expect(conflictResponse.status).toBe(409);
    expect((await json(conflictResponse)).error?.code).toBe(
      "IDEMPOTENCY_CONFLICT",
    );

    const missingIdempotencyKey = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: createBody,
    });
    expect(missingIdempotencyKey.status).toBe(400);

    expect((await fetch(`${baseUrl}/api/orders/${code}`)).status).toBe(404);
    expect((await fetch(`${baseUrl}/api/orders/my-orders`)).status).toBe(401);

    const wrongLookup = await fetch(`${baseUrl}/api/orders/lookup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, phone: "0987654321" }),
    });
    expect(wrongLookup.status).toBe(404);

    const validLookup = await fetch(`${baseUrl}/api/orders/lookup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, phone: "0912345678" }),
    });
    expect(validLookup.status).toBe(200);

    const deniedCancel = await fetch(`${baseUrl}/api/orders/${code}/cancel`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason: "Kiểm thử quyền huỷ", phone: "0987654321" }),
    });
    expect(deniedCancel.status).toBe(404);

    const allowedCancel = await fetch(`${baseUrl}/api/orders/${code}/cancel`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason: "Kiểm thử quyền huỷ", phone: "0912345678" }),
    });
    expect(allowedCancel.status).toBe(200);
  });

  it("chỉ chủ review hoặc admin mới được xóa", async () => {
    const review = await catalogService.createReview({
      userId: "owner-user",
      userName: "Owner",
      rating: 5,
      content: "Đánh giá kiểm thử quyền sở hữu",
      recipeName: "Original Fire",
      isVerified: false,
    });
    const attackerToken = generateToken({
      userId: "attacker-user",
      name: "Attacker",
      email: "attacker@example.com",
      role: "CUSTOMER",
    });
    const denied = await fetch(`${baseUrl}/api/reviews/${review.id}`, {
      method: "DELETE",
      headers: { Cookie: `${USER_SESSION_COOKIE}=${attackerToken}` },
    });
    expect(denied.status).toBe(403);

    const ownerToken = generateToken({
      userId: "owner-user",
      name: "Owner",
      email: "owner@example.com",
      role: "CUSTOMER",
    });
    const deleted = await fetch(`${baseUrl}/api/reviews/${review.id}`, {
      method: "DELETE",
      headers: { Cookie: `${USER_SESSION_COOKIE}=${ownerToken}` },
    });
    expect(deleted.status).toBe(200);
  });
});
