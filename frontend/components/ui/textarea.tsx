import * as React from "react";
import { cn } from "@/lib/utils";
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn("min-h-28 w-full rounded-control border border-border bg-white px-3.5 py-3 text-sm text-secondary transition placeholder:text-text-muted hover:border-slate-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10", className)} {...props} />
));
Textarea.displayName = "Textarea";
