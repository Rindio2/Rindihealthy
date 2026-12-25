import type { Metadata } from "next";
import { CatalogProductGrid } from "@/components/products/CatalogProductGrid";
import { getCatalogProducts } from "@/lib/catalog/server";

export const metadata: Metadata = {
  title: "Công thức ginger shot",
  description:
    "Khám phá Original Citrus, Tropical Ginger, Green Detox, Crimson Boost và nhiều công thức ginger shot ép tươi.",
  alternates: { canonical: "/products" },
};

export const revalidate = 60;

export default async function ProductsPage() {
  const products = await getCatalogProducts();
  return (
    <main className="products-page">
      <CatalogProductGrid products={products} />
    </main>
  );
}
