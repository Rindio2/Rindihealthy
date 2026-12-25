import type { MetadataRoute } from "next";
import { getCatalogProducts } from "@/lib/catalog/server";
import { absoluteSiteUrl } from "@/lib/config/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getCatalogProducts();
  const lastModified = new Date();
  return [
    { url: absoluteSiteUrl("/"), lastModified, changeFrequency: "weekly", priority: 1 },
    { url: absoluteSiteUrl("/products"), lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteSiteUrl("/customize"), lastModified, changeFrequency: "monthly", priority: 0.9 },
    ...products.filter((product) => product.isActive).map((product) => ({
      url: absoluteSiteUrl(`/products/${product.slug}`),
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
