import { create } from "zustand";
import {
  readApiResponse,
  requestErrorMessage,
} from "@/lib/http/api-response";
import type { LoginInput, RegisterInput, UserProfile } from "@/types/user";

type AuthResponseData = {
  authenticated?: boolean;
  user?: UserProfile;
  role?: string;
};

const INVALID_AUTH_RESPONSE =
  "Máy chủ trả về dữ liệu đăng nhập không hợp lệ. Vui lòng thử lại.";

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: "login" | "register";
  openAuthModal: (tab?: "login" | "register") => void;
  closeAuthModal: () => void;
  checkSession: () => Promise<void>;
  login: (credentials: LoginInput) => Promise<{ ok: boolean; error?: string; role?: string }>;
  loginWithGoogle: (payload: { credential?: string; accessToken?: string; code?: string }) => Promise<{ ok: boolean; error?: string; role?: string }>;
  register: (data: RegisterInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthModalOpen: false,
  authModalTab: "login",

  openAuthModal: (tab = "login") => {
    set({ isAuthModalOpen: true, authModalTab: tab });
  },

  closeAuthModal: () => {
    set({ isAuthModalOpen: false });
  },

  checkSession: async () => {
    try {
      set({ isLoading: true });
      const res = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await readApiResponse<AuthResponseData>(
        res,
        "Không thể kiểm tra phiên đăng nhập.",
      );
      if (result.ok && result.data.user) {
        set({ user: result.data.user });
        return;
      }
      set({ user: null });
    } catch {
      set({ user: null });
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (credentials) => {
    try {
      set({ isLoading: true });
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
        credentials: "same-origin",
      });
      const result = await readApiResponse<AuthResponseData>(
        res,
        "Đăng nhập thất bại. Vui lòng thử lại.",
      );
      if (!result.ok) {
        return {
          ok: false,
          error: result.error.message,
        };
      }

      const user = result.data.user;
      if (!user) return { ok: false, error: INVALID_AUTH_RESPONSE };
      set({
        user,
        isAuthModalOpen: false,
      });

      return { ok: true, role: result.data.role ?? user.role };
    } catch {
      return {
        ok: false,
        error: requestErrorMessage(),
      };
    } finally {
      set({ isLoading: false });
    }
  },

  loginWithGoogle: async (payload) => {
    try {
      set({ isLoading: true });
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "same-origin",
      });
      const result = await readApiResponse<AuthResponseData>(
        res,
        "Đăng nhập Google thất bại. Vui lòng thử lại.",
      );
      if (!result.ok) {
        return {
          ok: false,
          error: result.error.message,
        };
      }

      const user = result.data.user;
      if (!user) return { ok: false, error: INVALID_AUTH_RESPONSE };
      set({
        user,
        isAuthModalOpen: false,
      });

      return { ok: true, role: result.data.role ?? user.role };
    } catch {
      return {
        ok: false,
        error: requestErrorMessage(),
      };
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (data) => {
    try {
      set({ isLoading: true });
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "same-origin",
      });
      const result = await readApiResponse<AuthResponseData>(
        res,
        "Đăng ký thất bại. Vui lòng thử lại.",
      );
      if (!result.ok) {
        return {
          ok: false,
          error: result.error.message,
        };
      }

      const user = result.data.user;
      if (!user) return { ok: false, error: INVALID_AUTH_RESPONSE };
      set({
        user,
        isAuthModalOpen: false,
      });

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: requestErrorMessage(),
      };
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // ignore
    } finally {
      set({ user: null });
    }
  },

  updateProfile: async (updates) => {
    try {
      set({ isLoading: true });
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "same-origin",
      });
      const result = await readApiResponse<AuthResponseData>(
        res,
        "Không thể cập nhật hồ sơ.",
      );
      if (!result.ok) {
        return {
          ok: false,
          error: result.error.message,
        };
      }

      const user = result.data.user;
      if (!user) return { ok: false, error: INVALID_AUTH_RESPONSE };
      set({ user });
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: requestErrorMessage(),
      };
    } finally {
      set({ isLoading: false });
    }
  },
}));
