import { apiClient } from "@/lib/api-client";
import type { ApiBrand, ApiCategory } from "@/lib/api/types";

let categoryCache: { at: number; promise: Promise<ApiCategory[]> } | null = null;
const TTL = 5 * 60_000;

/** GET /categories -> { items }. Có cache 5 phút vì sản phẩm cần tra slug theo category_id. */
export function fetchCategories(force = false): Promise<ApiCategory[]> {
  if (!force && categoryCache && Date.now() - categoryCache.at < TTL) return categoryCache.promise;
  const promise = apiClient.get<{ items: ApiCategory[] }>("/categories").then((res) => res.data.items).catch((error) => { categoryCache = null; throw error; });
  categoryCache = { at: Date.now(), promise };
  return promise;
}

export async function categorySlugMap(): Promise<Map<string, string>> {
  return new Map((await fetchCategories()).map((c) => [c._id, c.slug]));
}

/** GET /brands -> { items } */
export async function fetchBrands(): Promise<ApiBrand[]> {
  return (await apiClient.get<{ items: ApiBrand[] }>("/brands")).data.items;
}
