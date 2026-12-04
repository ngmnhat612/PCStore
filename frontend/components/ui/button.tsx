import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50", {
  variants: {
    variant: {
      default: "bg-primary text-white shadow-sm hover:bg-primary-hover",
      outline: "border border-border bg-white text-secondary hover:border-slate-300 hover:bg-slate-50",
      secondary: "bg-surface-muted text-secondary hover:bg-slate-200",
      ghost: "text-text-secondary hover:bg-surface-muted hover:text-secondary",
      destructive: "bg-danger text-white hover:bg-red-700",
      link: "text-primary underline-offset-4 hover:underline"
    },
    size: {
      default: "h-11 px-5",
      sm: "h-9 px-3.5 text-[13px]",
      lg: "h-12 px-7 text-[15px]",
      icon: "h-10 w-10"
    }
  },
  defaultVariants: { variant: "default", size: "default" }
});

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = "Button";
