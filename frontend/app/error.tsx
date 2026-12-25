"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "60vh",
      padding: "2rem",
      textAlign: "center",
      color: "var(--charcoal, #1e293b)",
      backgroundColor: "var(--cream, #f4f6f8)"
    }}>
      <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem", fontWeight: "bold" }}>
        Đã có lỗi xảy ra khi tải trang
      </h2>
      <p style={{ color: "var(--muted, #64748b)", marginBottom: "1.5rem", maxWidth: "500px" }}>
        Vui lòng bấm thử lại để tải lại dữ liệu công thức.
      </p>
      <div style={{ display: "flex", gap: "1rem" }}>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            padding: "0.75rem 1.5rem",
            backgroundColor: "#15803d",
            color: "#ffffff",
            fontWeight: "600",
            borderRadius: "0.5rem",
            border: "none",
            cursor: "pointer"
          }}
        >
          Thử lại
        </button>
        <Link
          href="/"
          style={{
            padding: "0.75rem 1.5rem",
            backgroundColor: "#e5e9ee",
            color: "#1e293b",
            fontWeight: "600",
            borderRadius: "0.5rem",
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center"
          }}
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
