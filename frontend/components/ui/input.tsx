import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, type, ...props }, ref) => (
  <input type={type} className={cn("flex h-11 w-full rounded-control border border-border bg-white px-3.5 py-2 text-sm text-secondary transition placeholder:text-text-muted hover:border-slate-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60", className)} ref={ref} {...props} />
));
Input.displayName = "Input";
