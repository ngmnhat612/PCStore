import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title = "Đã xảy ra lỗi",
  message = "Vui lòng thử lại sau.",
  onRetry,
  retrying = false,
  compact = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "rounded-card border border-dashed border-red-200 bg-red-50 text-center",
        compact ? "px-6 py-10" : "px-6 py-16",
        className
      )}
    >
      <p className="font-semibold text-red-700">{title}</p>
      {message && <p className="mt-1 text-sm text-red-500">{message}</p>}
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          disabled={retrying}
          onClick={onRetry}
          className="mt-4 border-red-200 text-red-600 hover:bg-red-50"
        >
          {retrying ? "Đang thử lại…" : "Thử lại"}
        </Button>
      )}
    </div>
  );
}
