"use client";

import Link from "next/link";
import { Menu, ShoppingBag, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useCartStore } from "@/stores/cart-store";
import { CartDrawer } from "@/components/cart/CartDrawer";

const navItems = [
  { href: "/products", label: "Sản phẩm" },
  { href: "/customize", label: "Tạo công thức" },
  { href: "/#ingredients", label: "Nguyên liệu" },
  { href: "/#story", label: "Câu chuyện" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = useCartStore((state) => state.items);
  const setCartOpen = useCartStore((state) => state.setOpen);
  const count = items.reduce((total, item) => total + item.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <Link className="brand" href="/" aria-label="GINGER SPARK - Trang chủ">
          <span className="brand-mark">GS</span>
          <span>
            GINGER
            <b>SPARK</b>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Điều hướng chính">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <button
            className="icon-button cart-button"
            type="button"
            aria-label={`Mở giỏ hàng, ${count} sản phẩm`}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={20} strokeWidth={1.8} />
            {count > 0 && <span className="cart-badge">{count}</span>}
          </button>
          <Link className="button button-dark header-cta" href="/customize">
            <Sparkles size={16} />
            Tạo shot của bạn
          </Link>
          <button
            className="icon-button mobile-menu-button"
            type="button"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <nav className="mobile-nav" aria-label="Điều hướng di động">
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
          <Link
            className="button button-orange"
            href="/customize"
            onClick={() => setMobileOpen(false)}
          >
            Tạo shot của bạn
          </Link>
        </nav>
      )}
      <CartDrawer />
    </>
  );
}
