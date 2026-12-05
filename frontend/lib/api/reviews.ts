import { apiClient } from "@/lib/api-client";
import type { Paginated } from "@/lib/api/types";

// ---------------------------------------------------------------------------
// Backend response types (phản ánh đúng service.create() và schema)
// ---------------------------------------------------------------------------

export type ApiReview = {
  _id: string;
  guest_name: string | null;
  comment: string | null;
  rating: number | null;
  created_at: string;
};

export type ApiCreateReviewResponse = ApiReview & {
  product_id: string;
  product_rating: { avg_rating: number; review_count: number } | null;
};

// ---------------------------------------------------------------------------
// Mapped (UI) type
// ---------------------------------------------------------------------------

export type Review = {
  id: string;
  authorName: string;
  comment: string | null;
  rating: number | null;
  createdAt: string;
};

// ---------------------------------------------------------------------------
// Mapper
// ---------------------------------------------------------------------------

export function mapReview(api: ApiReview): Review {
  return {
    id: String(api._id),
    authorName: api.guest_name ?? "Ẩn danh",
    comment: api.comment ?? null,
    rating: api.rating ?? null,
    createdAt: api.created_at,
  };
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export type ReviewsQuery = { page?: number; limit?: number };

/** GET /products/:productId/reviews — công khai, không cần JWT */
export async function fetchReviews(
  productId: string,
  query: ReviewsQuery = {}
): Promise<Paginated<Review> & { summary?: { avg_rating: number; review_count: number } }> {
  const params: Record<string, number> = {};
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  const res = await apiClient.get<
    Paginated<ApiReview> & { summary?: { avg_rating: number; review_count: number } }
  >(
    `/products/${productId}/reviews`,
    { params }
  );
  return { ...res.data, items: res.data.items.map(mapReview) };
}

export type CreateGuestReviewPayload = {
  comment: string;
  guest_name: string;
};

export type CreateUserReviewPayload = {
  comment?: string;
  rating?: number;
};

/** POST /products/:productId/reviews — OptionalJwtGuard (token tự động gắn bởi api-client) */
export async function createReview(
  productId: string,
  payload: CreateGuestReviewPayload | CreateUserReviewPayload
): Promise<ApiCreateReviewResponse> {
  const res = await apiClient.post<ApiCreateReviewResponse>(
    `/products/${productId}/reviews`,
    payload
  );
  return res.data;
}
