"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, ArrowRight, ShieldCheck } from "lucide-react";
import {
  readApiResponse,
  requestErrorMessage,
} from "@/lib/http/api-response";

type AdminLoginResponse = {
  authenticated: boolean;
};

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await readApiResponse<AdminLoginResponse>(
        res,
        "Tên đăng nhập hoặc mật khẩu không chính xác.",
      );

      if (!result.ok) {
        setError(result.error.message);
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError(requestErrorMessage());
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-card">
      <div className="admin-login-header">
        <div className="admin-badge-icon">
          <ShieldCheck size={28} />
        </div>
        <h1>Đăng nhập Quản Trị</h1>
        <p>Hệ thống quản lý đơn hàng GINGER SPARK</p>
      </div>

      {error && (
        <div className="admin-login-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-login-form">
        <div className="admin-field">
          <label htmlFor="username">Tài khoản quản trị</label>
          <div className="admin-input-wrap">
            <User size={18} />
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-field">
          <label htmlFor="password">Mật khẩu</label>
          <div className="admin-input-wrap">
            <Lock size={18} />
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          className="button button-dark admin-submit-btn"
          disabled={loading}
        >
          {loading ? "Đang xác thực..." : "Đăng nhập hệ thống"} <ArrowRight size={18} />
        </button>
      </form>

    </div>
  );
}
