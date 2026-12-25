import { afterEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth-store";

const initialState = useAuthStore.getState();

afterEach(() => {
  vi.restoreAllMocks();
  useAuthStore.setState({
    ...initialState,
    user: null,
    isLoading: false,
    isAuthModalOpen: false,
    authModalTab: "login",
  });
});

describe("auth store", () => {
  it("không hiển thị lỗi phân tích JSON khi proxy trả text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Internal Server Error", {
        status: 500,
        headers: { "content-type": "text/plain" },
      }),
    );

    const result = await useAuthStore
      .getState()
      .loginWithGoogle({ accessToken: "google-access-token-for-test" });

    expect(result).toEqual({
      ok: false,
      error: "Dịch vụ đang tạm thời gián đoạn. Vui lòng thử lại sau.",
    });
    expect(result.error).not.toContain("Unexpected token");
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it("giữ nguyên thông báo JSON hợp lệ từ backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        {
          ok: false,
          error: {
            message: "Đăng nhập Google đang tạm thời không khả dụng.",
            code: "GOOGLE_AUTH_NOT_CONFIGURED",
          },
        },
        { status: 503 },
      ),
    );

    const result = await useAuthStore
      .getState()
      .loginWithGoogle({ credential: "google-id-token-for-test" });

    expect(result).toEqual({
      ok: false,
      error: "Đăng nhập Google đang tạm thời không khả dụng.",
    });
  });

  it("lưu người dùng sau khi đăng nhập thành công", async () => {
    const user = {
      id: "usr_test",
      name: "Người dùng thử",
      email: "user@example.com",
      role: "CUSTOMER" as const,
      createdAt: "2026-08-26T00:00:00.000Z",
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ ok: true, data: { user, role: user.role } }),
    );

    const result = await useAuthStore.getState().login({
      emailOrUsername: user.email,
      password: "valid-password",
    });

    expect(result).toEqual({ ok: true, role: "CUSTOMER" });
    expect(useAuthStore.getState().user).toEqual(user);
  });
});
