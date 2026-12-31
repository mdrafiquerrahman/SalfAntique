import type { MetadataRoute } from "next";
import { getActiveProducts } from "@/lib/supabase/data";

export const dynamic = "force-dynamic";

const BASE_URL = "https://ethenicglitz.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getActiveProducts();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/jewelry`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/collections`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/office`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/support`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/appointment`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/refund-policy`, changeFrequency: "yearly", priority: 0.4 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${BASE_URL}/products/${product.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...productRoutes];
}
