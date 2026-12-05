"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createReview,
  fetchReviews,
  mapReview,
  type Review,
} from "@/lib/api/reviews";
import { ApiError } from "@/lib/api-client";
import {
  getSocket,
  joinProductRoom,
  leaveProductRoom,
  type ReviewNewPayload,
  type RatingUpdatedPayload,
} from "@/lib/socket";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      className={`h-6 w-6 transition ${filled ? "text-amber-400" : "text-slate-300 hover:text-amber-300"}`}
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="border-b border-border py-4 last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
            {(review.authorName ?? "?")[0].toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-secondary">{review.authorName}</p>
            <p className="text-[11px] text-text-muted">{formatDate(review.createdAt)}</p>
          </div>
        </div>
        {review.rating !== null && (
          <div className="flex shrink-0 items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon key={s} filled={s <= review.rating!} />
            ))}
          </div>
        )}
      </div>
      {review.comment && (
        <p className="mt-2 text-sm leading-6 text-text-secondary">{review.comment}</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

const LIMIT = 10;

export function ProductReviews({
  productId,
  initialRating,
  initialReviewCount,
}: {
  productId: string;
  initialRating: number;
  initialReviewCount: number;
}) {
  const { user, toast } = useApp();

  // List state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Rating summary (updated after a rating is submitted)
  const [avgRating, setAvgRating] = useState(initialRating);
  const [reviewCount, setReviewCount] = useState(initialReviewCount);

  // Guest form
  const [guestName, setGuestName] = useState("");
  const [comment, setComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  // Khóa đồng bộ: chặn gửi 2 lần khi 2 sự kiện submit đến trước khi state kịp cập nhật
  const commentLock = useRef(false);

  // Rating form (logged-in users only)
  const [hoverStar, setHoverStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Các id review đã có trong danh sách. Một review mới có thể đến 2 đường (response HTTP và
  // sự kiện socket review:new, kể cả với chính người gửi) nên phải chống trùng ở một chỗ duy nhất.
  const knownIds = useRef<Set<string>>(new Set());

  const addReview = useCallback((r: Review) => {
    if (knownIds.current.has(r.id)) return;
    knownIds.current.add(r.id);
    setReviews((prev) => [r, ...prev]);
    setTotal((t) => t + 1);
  }, []);

  // Reset everything when product changes
  const prevProductId = useRef(productId);
  useEffect(() => {
    if (prevProductId.current !== productId) {
      prevProductId.current = productId;
      knownIds.current = new Set();
      setReviews([]);
      setPage(1);
      setTotalPages(1);
      setTotal(0);
      setAvgRating(initialRating);
      setReviewCount(initialReviewCount);
      setGuestName("");
      setComment("");
      setSelectedStar(0);
      setRatingComment("");
      setRatingSubmitted(false);
    }
  }, [productId, initialRating, initialReviewCount]);

  // Load reviews
  const loadReviews = useCallback(
    async (p: number) => {
      setListLoading(true);
      setListError(null);
      try {
        const res = await fetchReviews(productId, { page: p, limit: LIMIT });
        knownIds.current = new Set(res.items.map((r) => r.id));
        setReviews(res.items);
        setTotalPages(res.totalPages);
        setTotal(res.total);
        if (res.summary) {
          setAvgRating(res.summary.avg_rating);
          setReviewCount(res.summary.review_count);
        }
      } catch {
        setListError("Không thể tải đánh giá. Vui lòng thử lại.");
      } finally {
        setListLoading(false);
      }
    },
    [productId]
  );

  useEffect(() => {
    loadReviews(page);
  }, [loadReviews, page]);

  // ---------------------------------------------------------------------------
  // WebSocket: join/leave room, listen for realtime events
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let sock: ReturnType<typeof getSocket>;
    try {
      sock = getSocket();
    } catch {
      // Socket không khởi tạo được (server offline) — REST API vẫn hoạt động
      return;
    }

    // Hàm join room — dùng lại khi reconnect
    function joinRoom() {
      joinProductRoom(sock, productId);
    }

    // Tham gia room ngay khi socket đã kết nối, hoặc ngay nếu đã connected
    if (sock.connected) {
      joinRoom();
    } else {
      sock.once("connect", joinRoom);
    }

    // Tham gia lại room sau khi reconnect (socket.once("connect") chỉ chạy 1 lần)
    sock.on("connect", joinRoom);

    // Listener: review mới
    function onReviewNew(payload: ReviewNewPayload) {
      // Chỉ xử lý nếu review thuộc sản phẩm đang xem
      if (!payload || payload.productId !== productId) return;
      const { review } = payload;
      if (!review?._id) return; // payload không hợp lệ — bỏ qua

      const mapped = mapReview({
        _id: review._id,
        guest_name: review.guest_name,
        comment: review.comment,
        rating: review.rating,
        created_at: review.created_at,
      });

      addReview(mapped); // đã chống trùng
    }

    // Listener: rating tổng hợp cập nhật
    function onRatingUpdated(payload: RatingUpdatedPayload) {
      if (!payload || payload.productId !== productId) return;
      if (typeof payload.avg_rating === "number") setAvgRating(payload.avg_rating);
      if (typeof payload.review_count === "number") setReviewCount(payload.review_count);
    }

    sock.on("review:new", onReviewNew);
    sock.on("rating:updated", onRatingUpdated);

    // Cleanup: rời room, gỡ listeners — không disconnect socket dùng chung
    return () => {
      sock.off("connect", joinRoom);
      sock.off("review:new", onReviewNew);
      sock.off("rating:updated", onRatingUpdated);
      if (sock.connected) {
        leaveProductRoom(sock, productId);
      }
    };
  }, [productId, addReview]); // chạy lại khi đổi sản phẩm

  // Submit guest comment (no login required, no rating)
  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    const trimmedComment = comment.trim();
    const trimmedName = guestName.trim();
    if (!trimmedComment) {
      toast("Lỗi", "Vui lòng nhập nội dung bình luận.", "error");
      return;
    }
    if (!trimmedName) {
      toast("Lỗi", "Vui lòng nhập tên của bạn.", "error");
      return;
    }
    if (commentLock.current) return;
    commentLock.current = true;
    setSubmittingComment(true);
    try {
      const res = await createReview(productId, {
        comment: trimmedComment,
        guest_name: trimmedName,
      });
      addReview(mapReview(res));
      setComment("");
      setGuestName("");
      toast("Đã gửi bình luận", "Cảm ơn bạn đã để lại nhận xét.", "success");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.messages[0]
          : "Không gửi được bình luận. Vui lòng thử lại.";
      toast("Lỗi", msg, "error");
    } finally {
      commentLock.current = false;
      setSubmittingComment(false);
    }
  }

  // Submit rating (login required, optionally with comment)
  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (selectedStar < 1 || selectedStar > 5) {
      toast("Lỗi", "Vui lòng chọn số sao (1–5).", "error");
      return;
    }
    setSubmittingRating(true);
    try {
      const payload: { rating: number; comment?: string } = { rating: selectedStar };
      const trimmedRatingComment = ratingComment.trim();
      if (trimmedRatingComment) payload.comment = trimmedRatingComment;

      const res = await createReview(productId, payload);
      addReview(mapReview(res));

      if (res.product_rating) {
        setAvgRating(res.product_rating.avg_rating);
        setReviewCount(res.product_rating.review_count);
      }

      setRatingSubmitted(true);
      setRatingComment("");
      toast("Cảm ơn bạn đã đánh giá!", undefined, "success");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.messages[0]
          : "Không gửi được đánh giá. Vui lòng thử lại.";
      toast("Lỗi", msg, "error");
    } finally {
      setSubmittingRating(false);
    }
  }

  return (
    <section>
      <h2 className="mb-5 text-2xl font-bold tracking-tight text-secondary">Đánh giá & Bình luận</h2>

      {/* Rating summary */}
      <Card className="mb-5 p-5">
        <div className="flex items-end gap-4">
          <div>
            <p className="price text-5xl text-secondary">
              {avgRating.toFixed(1)}
              <span className="text-base font-medium text-text-muted">/5</span>
            </p>
            <div className="mt-1 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <StarIcon key={s} filled={s <= Math.round(avgRating)} />
              ))}
            </div>
          </div>
          <p className="pb-1 text-sm text-text-muted">
            {reviewCount > 0 ? `${reviewCount} đánh giá` : "Chưa có đánh giá"}
          </p>
        </div>
      </Card>

      {/* Forms */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        {/* Guest comment form */}
        <Card className="p-5">
          <h3 className="mb-4 font-semibold text-secondary">Để lại bình luận</h3>
          <form onSubmit={handleSubmitComment} className="space-y-3">
            <div>
              <label className="field-label" htmlFor="guest-name">
                Tên của bạn <span className="text-danger">*</span>
              </label>
              <Input
                id="guest-name"
                type="text"
                maxLength={50}
                required
                placeholder="Nguyễn Văn A"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                disabled={submittingComment}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="guest-comment">
                Bình luận <span className="text-danger">*</span>
              </label>
              <Textarea
                id="guest-comment"
                rows={3}
                maxLength={1000}
                required
                className="resize-none"
                placeholder="Chia sẻ cảm nhận của bạn về sản phẩm…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={submittingComment}
              />
              <p className="mt-1 text-right text-[11px] text-text-muted">{comment.length}/1000</p>
            </div>
            <Button type="submit" className="w-full" disabled={submittingComment}>
              {submittingComment ? "Đang gửi…" : "Gửi bình luận"}
            </Button>
          </form>
        </Card>

        {/* Rating form — login required */}
        <Card className="p-5">
          <h3 className="mb-4 font-semibold text-secondary">Đánh giá sao</h3>
          {!user ? (
            <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <StarIcon key={s} filled={false} />
                ))}
              </div>
              <p className="text-sm text-text-secondary">
                Vui lòng đăng nhập để đánh giá sao.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link href="/login">Đăng nhập</Link>
              </Button>
            </div>
          ) : ratingSubmitted ? (
            <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <StarIcon key={s} filled={s <= selectedStar} />
                ))}
              </div>
              <p className="text-sm font-semibold text-success">Cảm ơn bạn đã đánh giá!</p>
              <p className="text-xs text-text-muted">Bạn đã chấm {selectedStar} sao cho sản phẩm này.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitRating} className="space-y-3">
              <div>
                <p className="field-label">Chọn số sao <span className="text-danger">*</span></p>
                <div
                  className="flex gap-1"
                  onMouseLeave={() => setHoverStar(0)}
                >
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-label={`${s} sao`}
                      onMouseEnter={() => setHoverStar(s)}
                      onClick={() => setSelectedStar(s)}
                      disabled={submittingRating}
                      className="cursor-pointer disabled:cursor-not-allowed"
                    >
                      <StarIcon filled={s <= (hoverStar || selectedStar)} />
                    </button>
                  ))}
                </div>
                {selectedStar > 0 && (
                  <p className="mt-1 text-xs text-text-muted">
                    {["", "Rất tệ", "Tệ", "Bình thường", "Tốt", "Rất tốt"][selectedStar]}
                  </p>
                )}
              </div>
              <div>
                <label className="field-label" htmlFor="rating-comment">
                  Bình luận kèm đánh giá (tùy chọn)
                </label>
                <Textarea
                  id="rating-comment"
                  rows={3}
                  maxLength={1000}
                  className="resize-none"
                  placeholder="Chia sẻ thêm cảm nhận của bạn…"
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  disabled={submittingRating}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={submittingRating || selectedStar === 0}
              >
                {submittingRating ? "Đang gửi…" : "Gửi đánh giá"}
              </Button>
            </form>
          )}
        </Card>
      </div>

      {/* Review list */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-secondary">
            {total > 0 ? `${total} nhận xét` : "Nhận xét"}
          </h3>
          {listError && (
            <button
              onClick={() => loadReviews(page)}
              className="text-xs text-primary underline"
            >
              Thử lại
            </button>
          )}
        </div>

        {listLoading ? (
          <div className="space-y-4 py-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse space-y-2 border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-slate-100" />
                  <div className="h-4 w-24 rounded bg-slate-100" />
                </div>
                <div className="h-3 w-3/4 rounded bg-slate-100" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : listError ? (
          <p className="py-6 text-center text-sm text-text-muted">{listError}</p>
        ) : reviews.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-muted">
            Chưa có bình luận nào. Hãy là người đầu tiên nhận xét!
          </p>
        ) : (
          <>
            <div>
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Trước
                </Button>
                <span className="text-sm text-text-secondary">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </section>
  );
}
