"use client";

import {
  ORDER_STATUSES,
  STATUS_STEPS,
  type StatusHistoryEntry,
} from "@/lib/api/orders";

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/**
 * Renders a horizontal (desktop) / vertical (mobile) progress stepper
 * based on current_status and status_history from the backend.
 *
 * Data notes:
 * - STATUS_STEPS are the 4 canonical statuses 1→4.
 * - status_history contains real timestamps for each transition.
 * - If history is empty we show only the current step (no fake timestamps).
 */
export function OrderStatusTimeline({
  currentStatus,
  statusHistory,
}: {
  currentStatus: number;
  statusHistory: StatusHistoryEntry[];
}) {
  const currentStep = ORDER_STATUSES[currentStatus]?.step ?? 0;

  // Build a lookup: status number → timestamp from history
  const historyMap: Record<number, string> = {};
  for (const entry of statusHistory) {
    historyMap[entry.status] = entry.changed_at;
  }

  return (
    <div>
      {/* ── Stepper ── */}
      <div className="relative grid grid-cols-4 gap-1">
        {/* Connecting line behind circles */}
        <div
          className="absolute left-0 right-0 top-4 h-0.5 bg-slate-200"
          aria-hidden
        />
        <div
          className="absolute left-0 top-4 h-0.5 bg-primary transition-all duration-500"
          style={{ width: `${(currentStep / (STATUS_STEPS.length - 1)) * 100}%` }}
          aria-hidden
        />

        {STATUS_STEPS.map(({ status, label }, index) => {
          const done = index < currentStep;
          const active = index === currentStep;
          const timestamp = historyMap[status];

          return (
            <div
              key={status}
              className="relative flex flex-col items-center text-center"
            >
              {/* Circle */}
              <div
                className={[
                  "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                  done
                    ? "border-primary bg-primary text-white"
                    : active
                    ? "border-primary bg-white text-primary shadow-sm shadow-primary/20"
                    : "border-slate-200 bg-white text-text-muted",
                ].join(" ")}
                aria-current={active ? "step" : undefined}
              >
                {done ? "✓" : index + 1}
              </div>

              {/* Label */}
              <p
                className={[
                  "mt-2 text-[11px] font-semibold leading-tight",
                  done || active ? "text-secondary" : "text-text-muted",
                ].join(" ")}
              >
                {label}
              </p>

              {/* Timestamp — real data only */}
              {timestamp ? (
                <p className="mt-0.5 text-[10px] text-text-muted leading-tight">
                  {formatDateTime(timestamp)}
                </p>
              ) : active ? (
                <p className="mt-0.5 text-[10px] text-primary leading-tight">
                  Hiện tại
                </p>
              ) : !done ? (
                <p className="mt-0.5 text-[10px] text-text-muted leading-tight">
                  Chưa cập nhật
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* ── History table (if backend has records) ── */}
      {statusHistory.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Lịch sử cập nhật
          </p>
          <div className="divide-y divide-border rounded-xl border border-border">
            {[...statusHistory]
              .sort(
                (a, b) =>
                  new Date(b.changed_at).getTime() -
                  new Date(a.changed_at).getTime()
              )
              .map((entry, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span className="font-semibold text-secondary">
                    {ORDER_STATUSES[entry.status]?.label ??
                      `Trạng thái ${entry.status}`}
                  </span>
                  <span className="shrink-0 text-xs text-text-muted">
                    {formatDateTime(entry.changed_at)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {statusHistory.length === 0 && (
        <p className="mt-3 text-[11px] text-text-muted">
          Lịch sử trạng thái chưa có dữ liệu chi tiết.
        </p>
      )}
    </div>
  );
}
