"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);

  useEffect(() => {
    if (user) {
      if (user.role === "ADMIN") router.push("/admin");
      else router.push("/orders");
    } else {
      openAuthModal("login");
    }
  }, [user, openAuthModal, router]);

  return (
    <main className="auth-page-wrapper">
      <div className="auth-fallback-box">
        <h2>{t.auth.loginTitle}</h2>
        <p>{t.auth.loginSubtitle}</p>
        <button
          type="button"
          className="button button-orange"
          onClick={() => openAuthModal("login")}
        >
          {t.auth.loginBtn}
        </button>
      </div>
    </main>
  );
}
