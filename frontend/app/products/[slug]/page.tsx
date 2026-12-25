import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products } from "@/data/catalog";
import { ProductDetailContent } from "@/components/products/ProductDetailContent";
import { absoluteSiteUrl } from "@/lib/config/site";
import { getCatalogProductBySlug } from "@/lib/catalog/server";

export const revalidate = 60;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCatalogProductBySlug(slug);
  if (!product) return {};
  const imageUrl = absoluteSiteUrl(product.imageUrl || "/og.jpg");
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      url: absoluteSiteUrl(`/products/${product.slug}`),
      title: product.name,
      description: product.description,
      images: [{ url: imageUrl, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
      images: [imageUrl],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getCatalogProductBySlug(slug);
  if (!product) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: absoluteSiteUrl(product.imageUrl || "/og.jpg"),
    url: absoluteSiteUrl(`/products/${product.slug}`),
    brand: { "@type": "Brand", name: "GINGER SPARK" },
    offers: {
      "@type": "Offer",
      priceCurrency: "VND",
      price: product.basePrice,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
      <ProductDetailContent initialProduct={product} />
    </>
  );
}
