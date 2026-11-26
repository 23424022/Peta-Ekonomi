import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "glass"
  | "outline"
  | "ghost"
  | "danger";

type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "glass-btn-primary text-white hover:brightness-105 active:scale-[0.98]",
  secondary:
    "border border-white/80 bg-[var(--color-soft-tint)]/75 text-[var(--color-primary)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-[var(--color-soft-tint)]/95",
  glass:
    "glass-btn-clear text-[var(--color-ink)] hover:bg-white/75",
  outline:
    "glass-btn-clear text-[var(--color-ink)] hover:bg-white/80 hover:border-[var(--color-secondary)]/45",
  ghost:
    "text-[var(--color-ink-muted)] hover:bg-white/55 hover:text-[var(--color-primary)]",
  danger:
    "bg-rose-600/95 text-white shadow-sm backdrop-blur-md border border-rose-300/40 hover:bg-rose-700 active:scale-[0.98]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs rounded-xl sm:min-h-10 sm:px-3.5 sm:text-[13px]",
  md: "min-h-10 px-4 py-2 text-xs rounded-xl sm:min-h-11 sm:px-4.5 sm:py-2.5 sm:text-sm",
  lg: "min-h-11 px-5 py-2.5 text-sm rounded-2xl sm:min-h-12 sm:px-6 sm:py-3 sm:text-base",
  icon: "h-9 w-9 p-0 rounded-xl sm:h-10 sm:w-10",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        suppressHydrationWarning
        className={cn(
          "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 select-none cursor-pointer disabled:pointer-events-none disabled:opacity-55",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
