"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchBrands, fetchCategories } from "@/lib/api/categories";
import { fetchBestSellers, fetchNewProducts, fetchProduct, fetchProducts, type ProductQuery } from "@/lib/api/products";

/** Danh sách có lọc/sắp xếp/phân trang. keepPreviousData để đổi trang không bị nháy trống. */
export const useProducts = (query: ProductQuery) =>
  useQuery({ queryKey: ["products", query], queryFn: () => fetchProducts(query), placeholderData: keepPreviousData });

export const useNewProducts = (limit = 4) => useQuery({ queryKey: ["products", "new", limit], queryFn: () => fetchNewProducts(limit) });
export const useBestSellers = (limit = 4) => useQuery({ queryKey: ["products", "best-sellers", limit], queryFn: () => fetchBestSellers(limit) });

/** idOrSlug rỗng thì không gọi. data === null nghĩa là không tìm thấy sản phẩm. */
export const useProduct = (idOrSlug?: string) =>
  useQuery({ queryKey: ["product", idOrSlug], queryFn: () => fetchProduct(idOrSlug as string), enabled: Boolean(idOrSlug) });

export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: () => fetchCategories(), staleTime: 5 * 60_000 });
export const useBrands = () => useQuery({ queryKey: ["brands"], queryFn: fetchBrands, staleTime: 5 * 60_000 });
