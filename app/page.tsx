import { HeroExperience } from "@/components/sections/HeroExperience";
import { HomeSections } from "@/components/sections/HomeSections";
import { products } from "@/data/catalog";

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Công thức ginger shot GINGER SPARK",
    itemListElement: products
      .filter((product) => product.featured)
      .map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.name,
          description: product.description,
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
      <HomeSections />
    </main>
  );
}
