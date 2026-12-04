export function ProductDetailSkeleton() {
  return (
    <div className="animate-pulse">
      {/* breadcrumb */}
      <div className="mb-6 h-4 w-72 rounded bg-surface-muted" />

      <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr]">
        {/* image area */}
        <div>
          <div className="aspect-[4/3] rounded-2xl bg-surface-muted" />
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/3] rounded-xl bg-surface-muted" />
            ))}
          </div>
        </div>

        {/* info area */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="h-5 w-20 rounded bg-surface-muted" />
            <div className="h-5 w-16 rounded bg-surface-muted" />
          </div>
          <div className="h-9 w-3/4 rounded bg-surface-muted" />
          <div className="h-4 w-48 rounded bg-surface-muted" />
          <div className="border-y border-border py-6 space-y-3">
            <div className="h-10 w-36 rounded bg-surface-muted" />
            <div className="h-4 w-full rounded bg-surface-muted" />
            <div className="h-4 w-5/6 rounded bg-surface-muted" />
          </div>
          <div className="space-y-3">
            <div className="h-4 w-28 rounded bg-surface-muted" />
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-surface-muted" />
              ))}
            </div>
          </div>
          <div className="h-11 rounded-lg bg-surface-muted" />
        </div>
      </div>

      {/* specs / description skeleton */}
      <div className="mt-16 grid gap-10 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <div className="mb-5 h-7 w-48 rounded bg-surface-muted" />
          <div className="rounded-2xl border border-border p-6 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 w-full rounded bg-surface-muted" />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-5 h-7 w-48 rounded bg-surface-muted" />
          <div className="rounded-2xl border border-border p-6 h-48" />
        </div>
      </div>
    </div>
  );
}
