import type { Metadata } from "next";
import { HeroExperience } from "@/components/sections/HeroExperience";
import { HomeSections } from "@/components/sections/HomeSections";
import { absoluteSiteUrl } from "@/lib/config/site";
import { getCatalogIngredients, getCatalogProducts } from "@/lib/catalog/server";

export const revalidate = 60;
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const [products, ingredients] = await Promise.all([
    getCatalogProducts(),
    getCatalogIngredients(),
  ]);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Công thức ginger shot GINGER SPARK",
    url: absoluteSiteUrl("/"),
    itemListElement: products
      .filter((product) => product.featured && product.isActive)
      .map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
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
        },
      })),
  };

  return (
    <main className="home-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
      <HeroExperience />
      <HomeSections products={products} ingredients={ingredients} />
    </main>
  );
}
