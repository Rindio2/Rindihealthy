import Link from "next/link";
import { ArrowUpRight, AtSign } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <span className="footer-kicker">Gừng lên. Mood lên.</span>
          <h2>
            Một shot nhỏ.
            <br />
            Một cú bật lớn.
          </h2>
        </div>
        <Link className="round-link" href="/customize" aria-label="Tạo công thức">
          <ArrowUpRight />
        </Link>
      </div>
      <div className="footer-grid">
        <div className="brand footer-brand">
          <span className="brand-mark">GS</span>
          <span>
            GINGER
            <b>SPARK</b>
          </span>
        </div>
        <div>
          <p className="footer-label">Khám phá</p>
          <Link href="/products">Sản phẩm</Link>
          <Link href="/customize">Tạo công thức</Link>
          <Link href="/#ingredients">Nguyên liệu</Link>
        </div>
        <div>
          <p className="footer-label">Hỗ trợ</p>
          <Link href="/#faq">Câu hỏi thường gặp</Link>
          <a href="mailto:hello@gingerspark.vn">hello@gingerspark.vn</a>
          <a href="tel:19001234">1900 1234</a>
        </div>
        <div>
          <p className="footer-label">Theo dõi</p>
          <a href="#" aria-label="Instagram GINGER SPARK">
            <AtSign size={17} /> Instagram
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© 2026 GINGER SPARK. Demo thương mại điện tử.</p>
        <p>
          Sản phẩm là thực phẩm, không phải thuốc và không thay thế thuốc chữa
          bệnh.
        </p>
      </div>
    </footer>
  );
}
