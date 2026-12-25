"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Droplets,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { QuickQuiz } from "@/components/customizer/QuickQuiz";
import { IngredientShowcase } from "./IngredientShowcase";
import { TimelineExpectations } from "./TimelineExpectations";
import { useTranslation } from "@/lib/i18n";
import type { Ingredient, Product } from "@/types/catalog";

const CustomerReviews = dynamic(
  () =>
    import("@/components/reviews/CustomerReviews").then(
      (mod) => mod.CustomerReviews,
    ),
  { ssr: false },
);

export function HomeSections({
  products,
  ingredients,
}: {
  products: Product[];
  ingredients: Ingredient[];
}) {
  const { t, language } = useTranslation();
  const [showAllProducts, setShowAllProducts] = useState(false);

  const activeProducts = products.filter(
    (product) => product.featured && product.isActive,
  );
  const displayedProducts = showAllProducts
    ? activeProducts
    : activeProducts.slice(0, 4);

  const processList = language === "vi" ? [
    ["01", "Chọn củ", "Gừng già Việt Nam được chọn theo độ thơm và độ mọng."],
    ["02", "Ép lạnh", "Xử lý theo mẻ nhỏ để giữ trọn enzym sống và hương vị tươi sạch."],
    ["03", "Pha theo gu", "Điều chỉnh cay, chua, ngọt và in nhãn riêng của bạn."],
    ["04", "Giao tươi", "Đóng chai kín đáo và giao nhanh tận nơi theo lịch đã chọn."],
  ] : [
    ["01", "Root Selection", "Hand-selected Vietnamese heirloom ginger for maximum aroma and juice."],
    ["02", "Cold Pressing", "Processed in small micro-batches to preserve raw live enzymes."],
    ["03", "Custom Recipe", "Dial spice, tartness, and customize your personalized label."],
    ["04", "Fresh Delivery", "Eco-friendly chilled bottling and fast door-to-door delivery."],
  ];

  const faqItems = language === "vi" ? [
    ["Ginger shot bảo quản thế nào?", "Giữ lạnh 2–5°C trong ngăn mát và dùng theo hạn in trên chai. Lắc nhẹ trước khi uống."],
    ["Có thể giảm độ cay không?", "Có. Trong phòng pha chế (Customizer), bạn có thể chỉnh độ cay từ dịu nhẹ đến đậm đà và cân lại bằng vị trái cây."],
    ["Tôi có thể đặt giao định kỳ không?", "Phiên bản hiện tại phục vụ đơn giao một lần nhanh chóng; tính năng gói đăng ký tự động đang được hoàn thiện."],
    ["GINGER SPARK có phải là thuốc không?", "Không. Đây là đồ uống thực phẩm dinh dưỡng tự nhiên, không phải là thuốc và không thay thế thuốc chữa bệnh."],
  ] : [
    ["How to store the ginger shots?", "Keep refrigerated at 2–5°C and consume before the expiration date on the bottle. Shake well before drinking."],
    ["Can I reduce the spice level?", "Yes! In our Customizer, you can freely tune the ginger heat from mild to intense and balance with fruit sweetness."],
    ["Can I set up a recurring subscription?", "Currently we offer fresh one-off deliveries with express shipping; auto-recurring subscriptions will launch soon."],
    ["Is GINGER SPARK a medicine?", "No. This is a functional cold-pressed dietary beverage, not intended to diagnose, treat, or replace medical prescriptions."],
  ];

  return (
    <>
      <IngredientShowcase ingredients={ingredients} />

      <section className="section quiz-section" id="recommendations">
        <div className="quiz-intro">
          <span className="eyebrow">{t.home.customizerTeaser.badge}</span>
          <h2>{t.customizer.quizModalTitle}</h2>
          <p>{t.customizer.quizModalSubtitle}</p>
        </div>
        <QuickQuiz initialProducts={products} initialIngredients={ingredients} />
      </section>

      <TimelineExpectations />

      <section className="section products-section" id="products">
        <div className="section-heading products-heading">
          <div>
            <span className="eyebrow">{t.home.featuredProducts.badge}</span>
            <h2>{t.home.featuredProducts.title}</h2>
          </div>
        </div>
        <div className="products-grid">
          {displayedProducts.map((product, index) => (
            <ProductCard
              product={product}
              index={index}
              visual="photo"
              key={product.id}
            />
          ))}
        </div>
        {activeProducts.length > 4 && (
          <div className="products-more-wrap">
            <button
              type="button"
              className="button-outline-more"
              onClick={() => setShowAllProducts((value) => !value)}
            >
              {showAllProducts ? (
                <>
                  {language === "vi" ? "Thu gọn danh sách" : "Show less"}{" "}
                  <ChevronUp size={18} />
                </>
              ) : (
                <>
                  {language === "vi"
                    ? `Xem thêm (${activeProducts.length - 4} công thức khác)`
                    : `View more (${activeProducts.length - 4} other blends)`}{" "}
                  <ChevronDown size={18} />
                </>
              )}
            </button>
          </div>
        )}
      </section>

      <section className="section process-section" id="story">
        <div className="process-intro">
          <span className="eyebrow">
            {language === "vi" ? "Từ củ gừng đến chai nhỏ" : "From Organic Root to Bottle"}
          </span>
          <h2>
            {language === "vi"
              ? "Quy trình ngắn. Sự chỉn chu dài."
              : "Short Process. Long-term Craft."}
          </h2>
          <div className="process-seal">
            <ShieldCheck />
            <span>
              {language === "vi" ? (
                <>
                  MẺ NHỎ
                  <br />
                  ÉP TƯƠI
                </>
              ) : (
                <>
                  SMALL BATCH
                  <br />
                  COLD PRESSED
                </>
              )}
            </span>
          </div>
        </div>
        <div className="process-list">
          {processList.map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section faq-section" id="faq">
        <div>
          <span className="eyebrow">
            {language === "vi" ? "Hỏi nhanh · Đáp gọn" : "FAQ · Quick Answers"}
          </span>
          <h2>
            {language === "vi" ? "Trước khi bạn bật nắp." : "Before you take a sip."}
          </h2>
          <div className="faq-icons" aria-hidden="true">
            <Droplets />
            <Sparkles />
            <Leaf />
          </div>
        </div>
        <div className="faq-list">
          {faqItems.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <span>+</span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="section subscription-section">
        <div className="subscription-orbit" aria-hidden="true">
          <RefreshCw />
        </div>
        <span className="eyebrow">
          {language === "vi" ? "Giao định kỳ · Sắp ra mắt" : "Subscription · Coming Soon"}
        </span>
        <h2>
          {language === "vi"
            ? "Đặt giao một lần hôm nay. Lịch tự động đang được hoàn thiện."
            : "Order on-demand today. Automated subscriptions launching soon."}
        </h2>
        <p>
          {language === "vi"
            ? "Mọi đơn hiện tại chỉ giao một lần và không tự gia hạn. Chúng tôi sẽ mở lịch 7, 14 hoặc 30 ngày khi phần quản lý thanh toán định kỳ sẵn sàng."
            : "All current orders are fulfilled as on-demand one-off deliveries without auto-renewal. Flexible 7, 14, or 30-day recurring plans will be unlocked soon."}
        </p>
        <ul>
          <li>
            <Check />{" "}
            {language === "vi"
              ? "Giao lạnh một lần theo ngày đã chọn"
              : "Cold-chain express delivery on your selected date"}
          </li>
          <li>
            <Check />{" "}
            {language === "vi"
              ? "Không tự động tạo đơn mới"
              : "Zero surprise renewals or hidden fees"}
          </li>
          <li>
            <Check />{" "}
            {language === "vi"
              ? "Hỗ trợ đổi ngày giao linh hoạt"
              : "Flexible schedule adjustment support"}
          </li>
        </ul>
        <Link className="button button-dark" href="/customize">
          {language === "vi" ? "Tạo đơn giao một lần" : "Create Custom Order"}{" "}
          <ArrowRight size={18} />
        </Link>
      </section>

      <CustomerReviews />
    </>
  );
}
