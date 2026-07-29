import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Flame, Leaf, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { products } from "@/data/catalog";
import { formatVnd } from "@/lib/utils/format";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  return product
    ? {
        title: `${product.name} | GINGER SPARK`,
        description: product.description,
      }
    : {};
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();

  return (
    <main className="product-detail">
      <Link className="text-link detail-back" href="/products">
        <ArrowLeft size={17} /> Tất cả công thức
      </Link>
      <section className="detail-shell">
        <div
          className="detail-visual"
          style={{ "--accent": product.accent } as React.CSSProperties}
        >
          <span className="detail-number">GINGER SPARK / {product.slug.toUpperCase()}</span>
          <div
            className="detail-bottle"
            style={{ "--liquid": product.liquidColor } as React.CSSProperties}
            aria-label={`Chai ${product.name}`}
          >
            <span />
            <b>GINGER SPARK<br />{product.name}</b>
          </div>
        </div>
        <div className="detail-copy">
          <span className="eyebrow">Công thức nền</span>
          <h1>{product.name}</h1>
          <p className="detail-description">{product.description}</p>
          <div className="detail-notes">
            <div><Flame /><span>Độ cay<strong>{product.spiceLevel}/5</strong></span></div>
            <div><Leaf /><span>Thành phần<strong>{product.ingredients.join(", ")}</strong></span></div>
            <div><Sparkles /><span>Giá từ<strong>{formatVnd(product.basePrice)} / chai</strong></span></div>
          </div>
          <Link className="button button-orange" href={`/customize?base=${product.slug}`}>
            Tùy chỉnh công thức này <ArrowRight size={18} />
          </Link>
          <p className="detail-disclaimer">
            Hương vị mô tả mang tính cảm quan. Sản phẩm không phải thuốc.
          </p>
        </div>
      </section>
    </main>
  );
}
