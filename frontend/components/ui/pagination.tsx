import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Helper: build visible page numbers with ellipsis
// Always includes first, last, current, and neighbours within `window`.
// Returns numbers and "..." strings.
// ---------------------------------------------------------------------------

function buildPages(current: number, total: number, window = 2): (number | "...")[] {
  if (total <= 1) return [1];

  const pages: (number | "...")[] = [];
  const left  = Math.max(1, current - window);
  const right = Math.min(total, current + window);

  if (left > 1) {
    pages.push(1);
    if (left > 2) pages.push("...");
  }

  for (let i = left; i <= right; i++) pages.push(i);

  if (right < total) {
    if (right < total - 1) pages.push("...");
    pages.push(total);
  }

  return pages;
}

// ---------------------------------------------------------------------------
// Pagination component
// Shows number buttons even when totalPages === 1 (required by spec).
// Hides only when totalPages === 0 (truly empty result).
// ---------------------------------------------------------------------------

export function Pagination({
  page,
  totalPages,
  total,
  itemLabel = "sản phẩm",
  onPageChange,
  className = "",
}: {
  page: number;
  totalPages: number;
  total?: number;
  /** Đơn vị hiển thị cạnh tổng số, ví dụ "đơn hàng" */
  itemLabel?: string;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  // No results at all — no pagination to show
  if (totalPages === 0) return null;

  const pages = buildPages(page, totalPages);

  return (
    <div className={`flex flex-col items-center gap-3 sm:flex-row sm:justify-between border-t border-border pt-6 mt-8 ${className}`}>
      {/* Result summary */}
      <p className="order-2 text-xs text-text-muted sm:order-1">
        Trang <span className="font-semibold text-secondary">{page}</span>
        {" / "}
        <span className="font-semibold text-secondary">{totalPages}</span>
        {total !== undefined && (
          <> · <span className="font-semibold text-secondary">{total}</span> {itemLabel}</>
        )}
      </p>

      {/* Page buttons */}
      <nav aria-label="Phân trang" className="order-1 flex flex-wrap items-center justify-center gap-1 sm:order-2">
        {/* Previous */}
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Trang trước"
        >
          Trước
        </Button>

        {/* Page numbers */}
        {pages.map((p, i) =>
          p === "..." ? (
            <span
              key={`ellipsis-${i}`}
              className="flex h-9 min-w-9 items-center justify-center text-sm text-text-muted select-none"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-current={page === p ? "page" : undefined}
              aria-label={`Trang ${p}`}
              className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition ${
                page === p
                  ? "bg-secondary text-white"
                  : "border border-border bg-white text-secondary hover:border-slate-300 hover:bg-surface-muted"
              }`}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Trang sau"
        >
          Sau
        </Button>
      </nav>
    </div>
  );
}
