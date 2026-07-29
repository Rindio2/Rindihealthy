import type { Metadata } from "next";
import { ProductCard } from "@/components/products/ProductCard";
import { products } from "@/data/catalog";

export const metadata: Metadata = {
  title: "Công thức ginger shot | GINGER SPARK",
  description:
    "Khám phá Original Fire, Lemon Kick, Golden Turmeric, Pineapple Glow và nhiều công thức ép tươi.",
};

export default function ProductsPage() {
  return (
    <main className="products-page">
      <section className="catalog-hero">
        <span className="eyebrow">Bộ sưu tập 2026</span>
        <h1>Năm cá tính. Một nguồn gừng.</h1>
        <p>
          Bắt đầu bằng công thức có sẵn, hoặc dùng nó làm nền cho một chai mang
          tên riêng.
        </p>
      </section>
      <section className="catalog-grid">
        {products.map((product, index) => (
          <ProductCard product={product} index={index} key={product.id} />
        ))}
      </section>
    </main>
  );
}
