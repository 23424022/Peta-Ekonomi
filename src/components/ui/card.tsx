import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "glass" | "solid" | "tint";
}

export function Card({
  className,
  variant = "glass",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl transition-all duration-200",
        variant === "glass" &&
          "border border-[#c4d5cc] bg-[#f3f7f4] shadow-[0_1px_2px_rgba(10,42,32,0.06),0_10px_24px_-14px_rgba(10,42,32,0.16)]",
        variant === "solid" &&
          "border border-[#c4d5cc] bg-[#f3f7f4] shadow-[0_1px_2px_rgba(10,42,32,0.06),0_10px_24px_-14px_rgba(10,42,32,0.14)]",
        variant === "tint" &&
          "glass-panel border-[var(--color-primary)]/18 bg-[var(--color-soft-tint)]/80",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5 p-5 pb-3", className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-display text-[15px] font-semibold leading-snug tracking-[-0.015em] text-[var(--color-ink)] sm:text-base",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm leading-relaxed text-[var(--color-ink-muted)]", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-2", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center gap-3 p-5 pt-2", className)}
      {...props}
    />
  );
}
