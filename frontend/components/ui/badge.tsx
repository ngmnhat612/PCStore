import * as React from "react";
import { cn } from "@/lib/utils";

const styles = {
  default: "bg-primary-soft text-primary",
  secondary: "bg-surface-muted text-slate-700",
  success: "bg-success-soft text-green-700",
  warning: "bg-warning-soft text-amber-700",
  danger: "bg-danger-soft text-red-700",
  info: "bg-info-soft text-cyan-700"
};
export function Badge({ className, variant = "default", ...props }: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof styles }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none", styles[variant], className)} {...props} />;
}
