"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  X,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { activateFocusTrap } from "@/lib/utils/modal";
import { useTranslation } from "@/lib/i18n";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: (
            callback?: (notification: {
              isNotDisplayed: () => boolean;
              isSkippedMoment: () => boolean;
              getNotDisplayedReason: () => string;
              getSkippedReason: () => string;
            }) => void,
          ) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>,
          ) => void;
        };
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
            }) => void;
          }) => { requestAccessToken: () => void };
          initCodeClient: (config: {
            client_id: string;
            scope: string;
            ux_mode?: "popup" | "redirect";
            callback: (response: { code?: string; error?: string }) => void;
          }) => { requestCode: () => void };
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function AuthModal() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const isAuthModalOpen = useAuthStore((state) => state.isAuthModalOpen);
  const authModalTab = useAuthStore((state) => state.authModalTab);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const closeAuthModal = useAuthStore((state) => state.closeAuthModal);
  const login = useAuthStore((state) => state.login);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const registerUser = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form state
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const googleInitializedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  const completeGoogleLogin = useCallback(
    async (payload: { credential?: string; accessToken?: string }) => {
      setIsGoogleLoading(true);
      setErrorMessage("");
      setSuccessMessage(language === "vi" ? "Đang đăng nhập bằng tài khoản Google..." : "Signing in with Google...");

      try {
        const res = await loginWithGoogle(payload);
        if (res.ok) {
          setSuccessMessage(language === "vi" ? "Đăng nhập Google thành công!" : "Google sign-in successful!");
          if (res.role === "ADMIN") {
            router.push("/admin");
          }
          if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => closeAuthModal(), 500);
        } else {
          setSuccessMessage("");
          setErrorMessage(res.error || (language === "vi" ? "Đăng nhập Google thất bại." : "Google sign-in failed."));
        }
      } finally {
        setIsGoogleLoading(false);
      }
    },
    [loginWithGoogle, router, closeAuthModal, language],
  );

  // Load Google Identity Services script
  const handleGoogleCredentialResponse = useCallback(
    async (response: { credential?: string }) => {
      if (response.credential) {
        await completeGoogleLogin({ credential: response.credential });
      }
    },
    [completeGoogleLogin],
  );

  useEffect(() => {
    if (!isAuthModalOpen || !GOOGLE_CLIENT_ID) return;

    if (!document.getElementById("google-gsi-script")) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.accounts?.id && !googleInitializedRef.current) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredentialResponse,
          });
          googleInitializedRef.current = true;
        }
      };
      document.head.appendChild(script);
    } else if (window.google?.accounts?.id && !googleInitializedRef.current) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
      });
      googleInitializedRef.current = true;
    }
  }, [handleGoogleCredentialResponse, isAuthModalOpen]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setErrorMessage("");
      setSuccessMessage("");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [authModalTab, isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const modal = modalRef.current;
    if (!modal) return;

    return activateFocusTrap({
      container: modal,
      initialFocus: closeButtonRef.current,
      onEscape: closeAuthModal,
    });
  }, [closeAuthModal, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!loginIdentifier || !loginPassword) {
      setErrorMessage(language === "vi" ? "Vui lòng điền đầy đủ thông tin đăng nhập." : "Please fill in all fields.");
      return;
    }

    const res = await login({
      emailOrUsername: loginIdentifier,
      password: loginPassword,
    });

    if (res.ok) {
      setSuccessMessage(language === "vi" ? "Đăng nhập thành công!" : "Login successful!");
      if (res.role === "ADMIN") {
        router.push("/admin");
      }
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => closeAuthModal(), 500);
    } else {
      setErrorMessage(res.error || (language === "vi" ? "Đăng nhập thất bại." : "Login failed."));
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setErrorMessage(language === "vi" ? "Vui lòng điền đầy đủ Họ và tên, Email và Mật khẩu." : "Please fill in Name, Email and Password.");
      return;
    }

    if (regPassword.length < 10) {
      setErrorMessage(language === "vi" ? "Mật khẩu phải có tối thiểu 10 ký tự." : "Password must be at least 10 characters.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage(language === "vi" ? "Mật khẩu xác nhận không trùng khớp." : "Confirm password does not match.");
      return;
    }

    const res = await registerUser({
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim() || undefined,
      password: regPassword,
    });

    if (res.ok) {
      setSuccessMessage(language === "vi" ? "Đăng ký tài khoản thành công! Đang đăng nhập..." : "Account created successfully! Logging in...");
      setTimeout(() => closeAuthModal(), 600);
    } else {
      setErrorMessage(res.error || (language === "vi" ? "Đăng ký thất bại." : "Registration failed."));
    }
  }

  function handleGoogleAuthClick() {
    setErrorMessage("");
    setSuccessMessage("");
    if (!GOOGLE_CLIENT_ID) {
      setErrorMessage(language === "vi" ? "Đăng nhập Google chưa được cấu hình." : "Google Sign-in not configured.");
      return;
    }
    if (!window.google?.accounts) {
      setErrorMessage(
        language === "vi"
          ? "Dịch vụ Google Sign-In đang được khởi tạo, vui lòng thử lại sau vài giây."
          : "Google Sign-In service is initializing, please try again in a few seconds.",
      );
      return;
    }

    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "openid email profile",
        callback: async (response) => {
          if (response.access_token) {
            await completeGoogleLogin({
              accessToken: response.access_token,
            });
          } else if (response.error) {
            setSuccessMessage("");
            setErrorMessage(language === "vi" ? "Đăng nhập Google đã bị hủy hoặc xảy ra lỗi." : "Google sign-in was cancelled or failed.");
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.prompt();
      }
    }
  }

  return (
    <div
      className="auth-modal-backdrop"
      onClick={closeAuthModal}
    >
      <div
        className="auth-modal-container"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="auth-modal-close"
          onClick={closeAuthModal}
          aria-label={t.common.close}
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="auth-modal-header">
          <div className="auth-brand-badge">
            <Sparkles size={16} />
            <span>GINGER SPARK ACCOUNT</span>
          </div>
          <h2 id="auth-modal-title">
            {authModalTab === "login"
              ? t.auth.loginTitle
              : t.auth.registerTitle}
          </h2>
          <p>
            {authModalTab === "login"
              ? t.auth.loginSubtitle
              : t.auth.registerSubtitle}
          </p>

          <div className="auth-tab-switch">
            <button
              type="button"
              className={`auth-tab-btn ${authModalTab === "login" ? "active" : ""}`}
              onClick={() => openAuthModal("login")}
            >
              {t.auth.loginTab}
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${authModalTab === "register" ? "active" : ""}`}
              onClick={() => openAuthModal("register")}
            >
              {t.auth.registerTab}
            </button>
          </div>
        </div>

        {/* Alerts */}
        {errorMessage && (
            <div className="auth-alert error" role="alert">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
            <div className="auth-alert success" role="status">
            <CheckCircle2 size={18} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Google OAuth Button */}
        {GOOGLE_CLIENT_ID && <div className="auth-social-box">
          <button
            type="button"
            className="btn-google-auth"
            onClick={handleGoogleAuthClick}
            disabled={isGoogleLoading || isLoading}
          >
            <GoogleIcon />
            <span>
              {isGoogleLoading
                ? t.common.loading
                : authModalTab === "login"
                  ? t.auth.googleLogin
                  : t.auth.googleLogin}
            </span>
          </button>

          <div className="auth-divider">
            <span>{language === "vi" ? "hoặc qua email & mật khẩu" : "or with email & password"}</span>
          </div>
        </div>}

        {/* Form Body */}
        {authModalTab === "login" ? (
          <form className="auth-form" onSubmit={handleLoginSubmit}>
            <div className="auth-field">
              <label htmlFor="login-identifier">{language === "vi" ? "Email hoặc Số điện thoại" : "Email or Phone Number"}</label>
              <div className="auth-input-wrap">
                <Mail size={18} />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="name@example.com"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">{t.auth.password}</label>
              <div className="auth-input-wrap">
                <Lock size={18} />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn button-orange"
              disabled={isLoading || isGoogleLoading}
            >
              {isLoading ? t.auth.loggingIn : t.auth.loginBtn}
              <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegisterSubmit}>
            {/* 1. Họ và tên */}
            <div className="auth-field">
              <label htmlFor="reg-name">{t.auth.fullName} *</label>
              <div className="auth-input-wrap">
                <UserIcon size={18} />
                <input
                  id="reg-name"
                  type="text"
                  placeholder={t.auth.fullNamePlaceholder}
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* 2. Số điện thoại */}
            <div className="auth-field">
              <label htmlFor="reg-phone">{t.auth.phone}</label>
              <div className="auth-input-wrap">
                <Phone size={18} />
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={t.auth.phonePlaceholder}
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                />
              </div>
            </div>

            {/* 3. Email */}
            <div className="auth-field">
              <label htmlFor="reg-email">{t.auth.email} *</label>
              <div className="auth-input-wrap">
                <Mail size={18} />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* 4. Mật khẩu */}
            <div className="auth-field">
              <label htmlFor="reg-password">
                {t.auth.password} ({language === "vi" ? "tối thiểu 10 ký tự" : "min 10 characters"}) *
              </label>
              <div className="auth-input-wrap">
                <Lock size={18} />
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t.auth.passwordPlaceholder}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={10}
                />
              </div>
            </div>

            {/* 5. Xác nhận mật khẩu */}
            <div className="auth-field">
              <label htmlFor="reg-confirm-password">{t.auth.confirmPassword} *</label>
              <div className="auth-input-wrap">
                <Lock size={18} />
                <input
                  id="reg-confirm-password"
                  type="password"
                  placeholder={t.auth.confirmPasswordPlaceholder}
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  required
                  minLength={10}
                />
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn button-orange"
              disabled={isLoading || isGoogleLoading}
            >
              {isLoading ? t.auth.registering : t.auth.registerBtn}
              <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
