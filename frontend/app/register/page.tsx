"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);

  useEffect(() => {
    if (user) {
      router.push("/orders");
    } else {
      openAuthModal("register");
    }
  }, [user, openAuthModal, router]);

  return (
    <main className="auth-page-wrapper">
      <div className="auth-fallback-box">
        <h2>{t.auth.registerTitle}</h2>
        <p>{t.auth.registerSubtitle}</p>
        <button
          type="button"
          className="button button-orange"
          onClick={() => openAuthModal("register")}
        >
          {t.auth.registerBtn}
        </button>
      </div>
    </main>
  );
}
