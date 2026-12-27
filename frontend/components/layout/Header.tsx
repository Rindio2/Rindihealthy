"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  ShoppingBag,
  Sparkles,
  X,
  User as UserIcon,
  PackageCheck,
  Shield,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { cleanupLegacyOrderStorage } from "@/lib/orders/session";
import { activateFocusTrap } from "@/lib/utils/modal";
import { useTranslation } from "@/lib/i18n";

const CartDrawer = dynamic(
  () => import("@/components/cart/CartDrawer").then((mod) => mod.CartDrawer),
  { ssr: false },
);
const AuthModal = dynamic(
  () => import("@/components/auth/AuthModal").then((mod) => mod.AuthModal),
  { ssr: false },
);
const LogoutConfirmModal = dynamic(
  () =>
    import("@/components/ui/LogoutConfirmModal").then(
      (mod) => mod.LogoutConfirmModal,
    ),
  { ssr: false },
);

export function Header() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;
  const { t, language } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLElement>(null);

  const navItems = [
    { href: "/products", label: t.nav.products },
    { href: "/customize", label: t.nav.customize },
    { href: "/orders", label: t.nav.orders },
    { href: "/#ingredients", label: t.nav.ingredients },
    { href: "/#story", label: t.nav.story },
  ];

  const items = useCartStore((state) => state.items);
  const cartOpen = useCartStore((state) => state.isOpen);
  const setCartOpen = useCartStore((state) => state.setOpen);
  const count = items.reduce((total, item) => total + item.quantity, 0);

  const user = useAuthStore((state) => state.user);
  const isAuthModalOpen = useAuthStore((state) => state.isAuthModalOpen);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const logout = useAuthStore((state) => state.logout);
  const checkSession = useAuthStore((state) => state.checkSession);

  useEffect(() => {
    if (isAdminRoute) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanupLegacyOrderStorage();
    void checkSession();
    return () => window.removeEventListener("scroll", onScroll);
  }, [checkSession, isAdminRoute]);

  useEffect(() => {
    if (!userDropdownOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userDropdownOpen]);

  useEffect(() => {
    const mobileNavigationQuery = window.matchMedia("(max-width: 1200px)");
    const handleViewportChange = () => {
      if (!mobileNavigationQuery.matches) setMobileOpen(false);
    };

    mobileNavigationQuery.addEventListener("change", handleViewportChange);
    return () =>
      mobileNavigationQuery.removeEventListener("change", handleViewportChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const mobileNav = mobileNavRef.current;
    if (!mobileNav) return;

    return activateFocusTrap({
      container: mobileNav,
      onEscape: () => setMobileOpen(false),
    });
  }, [mobileOpen]);

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="site-header-inner">
        <Link
          className="brand"
          href="/"
          aria-label={language === "vi" ? "Rindi Healthy - Trang chủ" : "Rindi Healthy - Home"}
        >
          <Image
            src="/favicon-optimized.png"
            alt=""
            aria-hidden="true"
            className="brand-logo-img"
            width={256}
            height={256}
            sizes="40px"
            priority
          />
          <span className="brand-name">Rindi Healthy</span>
        </Link>

        <nav className="desktop-nav" aria-label={t.nav.menu}>
          {navItems.map((item) => {
            const isActive =
              item.href === "/products"
                ? pathname === "/products" || pathname?.startsWith("/products/")
                : !item.href.startsWith("/#") && pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={isActive ? "is-active" : undefined}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="header-actions">
          {/* Language Switcher */}
          <LanguageSwitcher variant="header" className="header-lang-switcher" />
          <span className="header-divider" aria-hidden="true" />

          {/* User Profile / Login Button */}
          {user ? (
            <div className="user-header-menu" ref={userMenuRef}>
              <button
                type="button"
                className={`user-profile-button ${user.role === "ADMIN" ? "is-admin" : ""}`}
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                aria-expanded={userDropdownOpen}
                aria-haspopup="menu"
                aria-controls="user-account-menu"
              >
                <div className="user-avatar-pill">
                  {user.role === "ADMIN" ? (
                    <Shield size={15} />
                  ) : (
                    <UserIcon size={15} />
                  )}
                </div>
                <span className="user-display-name">
                  {user.name.split(" ")[0]}
                </span>
                {user.role === "ADMIN" && (
                  <span className="user-role-badge">ADMIN</span>
                )}
                <ChevronDown size={14} className={userDropdownOpen ? "rotate-180" : ""} />
              </button>

              {userDropdownOpen && (
                <div className="user-dropdown-card" id="user-account-menu" role="menu">
                  <div className="user-dropdown-header">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </div>

                  <div className="user-dropdown-links">
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        className="user-dropdown-item admin-link"
                        role="menuitem"
                        onClick={() => setUserDropdownOpen(false)}
                      >
                        <Shield size={16} />
                        <span>{t.nav.adminDashboard}</span>
                      </Link>
                    )}

                    <Link
                      href="/orders"
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <PackageCheck size={16} />
                      <span>{t.nav.myOrders}</span>
                    </Link>

                    <Link
                      href="/customize"
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <Sparkles size={16} />
                      <span>{t.customizer.saveAndOrder}</span>
                    </Link>
                  </div>

                  <div className="user-dropdown-footer">
                    <button
                      type="button"
                      className="user-logout-button"
                      role="menuitem"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setLogoutConfirmOpen(true);
                      }}
                    >
                      <LogOut size={15} />
                      <span>{t.nav.logout}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="button button-auth-header"
              onClick={() => openAuthModal("login")}
            >
              <UserIcon size={16} />
              <span>{t.nav.login}</span>
            </button>
          )}

          {/* Cart Icon Button */}
          <button
            className="icon-button cart-button"
            type="button"
            aria-label={`${t.nav.cart}, ${count} ${t.common.shotsCount}`}
            onClick={() => {
              setMobileOpen(false);
              setCartOpen(true);
            }}
          >
            <ShoppingBag size={20} strokeWidth={1.8} />
            {count > 0 && <span className="cart-badge">{count}</span>}
          </button>

          <Link className="button button-dark header-cta" href="/customize">
            <Sparkles size={16} />
            {t.home.hero.ctaCustomize}
          </Link>

          <button
            className="icon-button mobile-menu-button"
            type="button"
            aria-label={mobileOpen ? t.common.close : t.nav.menu}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        </div>
      </header>

      {mobileOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label={t.common.close}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {mobileOpen && (
        <nav
          className="mobile-nav"
          id="mobile-navigation"
          aria-label={t.nav.menu}
          aria-modal="true"
          ref={mobileNavRef}
          role="dialog"
          tabIndex={-1}
        >
          {/* Language Switcher in Mobile Drawer */}
          <LanguageSwitcher variant="mobile" />

          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
            >
              <span>0{index + 1}</span>
              {item.label}
            </Link>
          ))}

          {user ? (
            <div className="mobile-user-box">
              <div className="mobile-user-info">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </div>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="button button-dark"
                  onClick={() => setMobileOpen(false)}
                >
                  <Shield size={16} /> {t.nav.adminDashboard}
                </Link>
              )}
              <Link
                href="/orders"
                className="button button-orange"
                onClick={() => setMobileOpen(false)}
              >
                <PackageCheck size={16} /> {t.nav.myOrders}
              </Link>
              <button
                type="button"
                className="mobile-logout-btn"
                onClick={() => {
                  setMobileOpen(false);
                  setLogoutConfirmOpen(true);
                }}
              >
                <LogOut size={16} /> {t.nav.logout}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button button-orange"
              onClick={() => {
                setMobileOpen(false);
                openAuthModal("login");
              }}
            >
              <UserIcon size={16} /> {t.nav.login} / {t.nav.register}
            </button>
          )}
        </nav>
      )}

      {cartOpen && <CartDrawer />}
      {isAuthModalOpen && <AuthModal />}
      {logoutConfirmOpen && (
        <LogoutConfirmModal
          isOpen={logoutConfirmOpen}
          onClose={() => setLogoutConfirmOpen(false)}
          onConfirm={async () => {
            await logout();
            setLogoutConfirmOpen(false);
          }}
        />
      )}
    </>
  );
}
