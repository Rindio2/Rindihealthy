import Link from "next/link";
import {
  ArrowRight,
  Check,
  Droplets,
  Flame,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Timer,
} from "lucide-react";
import { ingredients, products, reviews } from "@/data/catalog";
import { ProductCard } from "@/components/products/ProductCard";
import { QuickQuiz } from "@/components/customizer/QuickQuiz";
import { NewsletterForm } from "@/components/sections/NewsletterForm";

const moments = [
  { icon: Sun, time: "07:12", title: "Trước ngày bắt đầu", color: "#f6b73c" },
  { icon: Timer, time: "14:35", title: "Giữa nhịp deadline", color: "#c9e650" },
  { icon: Flame, time: "17:50", title: "Trước giờ vận động", color: "#e86a24" },
];

const process = [
  ["01", "Chọn củ", "Gừng già Việt Nam được chọn theo độ thơm và độ mọng."],
  ["02", "Ép lạnh", "Xử lý theo mẻ nhỏ để giữ hương vị sáng, sạch."],
  ["03", "Pha theo gu", "Điều chỉnh cay, chua, ngọt và nhãn riêng của bạn."],
  ["04", "Giao lạnh", "Đóng chai gọn gàng và gửi theo lịch đã chọn."],
];

export function HomeSections() {
  return (
    <>
      <section className="section moments-section" id="moments">
        <div className="section-heading split-heading">
          <div>
            <span className="eyebrow">Một shot · Nhiều khoảnh khắc</span>
            <h2>Ngày đổi nhịp. Shot đổi gu.</h2>
          </div>
          <p>
            Không có một công thức cho mọi ngày. Chọn cú bật vừa đúng khoảnh
            khắc của bạn.
          </p>
        </div>
        <div className="moments-grid">
          {moments.map((moment) => (
            <article
              key={moment.time}
              className="moment-card"
              style={{ "--moment": moment.color } as React.CSSProperties}
            >
              <div className="moment-orb">
                <moment.icon strokeWidth={1.35} />
              </div>
              <div>
                <span>{moment.time}</span>
                <h3>{moment.title}</h3>
              </div>
              <ArrowRight />
            </article>
          ))}
        </div>
      </section>

      <section className="section builder-preview" id="builder">
        <div className="builder-copy">
          <span className="eyebrow light">Phòng pha của bạn</span>
          <h2>
            Cay bao nhiêu.
            <br />
            Chua thế nào.
            <br />
            <em>Bạn quyết định.</em>
          </h2>
          <p>
            Năm bước gọn: chọn nền, chỉnh vị, thêm nguyên liệu, chọn gói và đặt
            tên lên nhãn.
          </p>
          <Link className="button button-cream" href="/customize">
            Vào phòng pha <ArrowRight size={18} />
          </Link>
        </div>
        <div className="builder-visual" aria-hidden="true">
          <div className="taste-axis">
            <span>CAY</span>
            <div><i style={{ width: "72%" }} /></div>
            <span>CHUA</span>
            <div><i style={{ width: "48%" }} /></div>
            <span>NGỌT</span>
            <div><i style={{ width: "32%" }} /></div>
          </div>
          <div className="editorial-bottle">
            <span className="editorial-cap" />
            <span className="editorial-label">TÊN CỦA BẠN</span>
          </div>
          <div className="formula-chip chip-one">Gừng + Chanh</div>
          <div className="formula-chip chip-two">Cay vừa</div>
        </div>
      </section>

      <section className="section products-section">
        <div className="section-heading products-heading">
          <div>
            <span className="eyebrow">Bốn công thức được gọi tên nhiều nhất</span>
            <h2>Bestsellers, nhưng không đại trà.</h2>
          </div>
          <Link className="text-link" href="/products">
            Xem tất cả <ArrowRight size={17} />
          </Link>
        </div>
        <div className="products-grid">
          {products
            .filter((product) => product.featured)
            .map((product, index) => (
              <ProductCard product={product} index={index} key={product.id} />
            ))}
        </div>
      </section>

      <section className="section quiz-section">
        <div className="quiz-intro">
          <span className="eyebrow">Không muốn nghĩ nhiều?</span>
          <h2>Ba câu hỏi. Một gợi ý đúng gu.</h2>
          <p>
            Chúng tôi ghép độ cay, trục chua–ngọt và thời điểm uống để tìm công
            thức khởi đầu hợp lý.
          </p>
        </div>
        <QuickQuiz />
      </section>

      <section className="section ingredient-section" id="ingredients">
        <div className="ingredient-header">
          <div>
            <span className="eyebrow light">Câu chuyện nguyên liệu</span>
            <h2>Ít thành phần. Nhiều cá tính.</h2>
          </div>
          <Leaf size={76} strokeWidth={0.8} />
        </div>
        <div className="ingredient-list">
          {ingredients.map((ingredient, index) => (
            <article key={ingredient.id}>
              <span>0{index + 1}</span>
              <div
                className="ingredient-swatch"
                style={{ background: ingredient.accent }}
                aria-hidden="true"
              />
              <h3>{ingredient.name}</h3>
              <p>{ingredient.description}</p>
              <b>+{new Intl.NumberFormat("vi-VN").format(ingredient.additionalPrice)}₫</b>
            </article>
          ))}
        </div>
      </section>

      <section className="section process-section" id="story">
        <div className="process-intro">
          <span className="eyebrow">Từ củ gừng đến chai nhỏ</span>
          <h2>Quy trình ngắn. Sự chỉn chu dài.</h2>
          <div className="process-seal">
            <ShieldCheck />
            <span>
              MẺ NHỎ
              <br />
              ÉP TƯƠI
            </span>
          </div>
        </div>
        <div className="process-list">
          {process.map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section subscription-section">
        <div className="subscription-orbit" aria-hidden="true">
          <RefreshCw />
        </div>
        <span className="eyebrow">Spark đều. Đỡ phải nhớ.</span>
        <h2>Đặt một lần, hoặc để shot tự tìm đến bạn.</h2>
        <p>
          Lịch 7, 14 hoặc 30 ngày. Giảm 8% cho gói định kỳ, tùy chỉnh hoặc tạm
          dừng bất cứ lúc nào.
        </p>
        <ul>
          <li><Check /> Giao lạnh theo lịch</li>
          <li><Check /> Đổi công thức mỗi kỳ</li>
          <li><Check /> Không phí cam kết</li>
        </ul>
        <Link className="button button-dark" href="/customize">
          Chọn lịch của bạn <ArrowRight size={18} />
        </Link>
      </section>

      <section className="section reviews-section">
        <div className="section-heading split-heading">
          <div>
            <span className="eyebrow">Người thật · Gu thật</span>
            <h2>Những cú bật đã được nếm thử.</h2>
          </div>
          <div className="rating-summary">
            <strong>4.9</strong>
            <span>
              <Star fill="currentColor" /> 126 đánh giá xác thực
            </span>
          </div>
        </div>
        <div className="reviews-track">
          {reviews.map((review) => (
            <article key={review.id}>
              <div className="stars" aria-label={`${review.rating} trên 5 sao`}>
                {Array.from({ length: review.rating }).map((_, index) => (
                  <Star key={index} size={15} fill="currentColor" />
                ))}
              </div>
              <blockquote>“{review.content}”</blockquote>
              <footer>
                <span>{review.userName}</span>
                <b>{review.recipeName}</b>
              </footer>
            </article>
          ))}
        </div>
      </section>

      <section className="section faq-section" id="faq">
        <div>
          <span className="eyebrow">Hỏi nhanh · Đáp gọn</span>
          <h2>Trước khi bạn bật nắp.</h2>
          <div className="faq-icons" aria-hidden="true">
            <Droplets />
            <Sparkles />
            <Leaf />
          </div>
        </div>
        <div className="faq-list">
          {[
            ["Ginger shot bảo quản thế nào?", "Giữ lạnh 2–5°C và dùng theo hạn in trên chai. Lắc nhẹ trước khi uống."],
            ["Có thể giảm độ cay không?", "Có. Trong phòng pha, bạn có thể chỉnh độ cay từ nhẹ đến mạnh và cân lại bằng chua hoặc ngọt."],
            ["Tôi có thể đổi lịch giao định kỳ?", "Bản demo mô phỏng lựa chọn lịch ngay khi đặt. Phiên bản tài khoản sẽ hỗ trợ đổi, tạm dừng hoặc bỏ qua kỳ."],
            ["GINGER SPARK có phải là thuốc không?", "Không. Đây là đồ uống thực phẩm, không nhằm chẩn đoán, điều trị hay phòng ngừa bệnh."],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<span>+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="newsletter-section">
        <div>
          <span className="eyebrow light">Spark mail</span>
          <h2>Nhận công thức mới, không nhận thư nhạt.</h2>
        </div>
        <NewsletterForm />
      </section>
    </>
  );
}
