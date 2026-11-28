import Link from "next/link";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/",
  compact = false,
  className,
}: BrandLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2 md:gap-3", className)}>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-sm ring-1 ring-white/40 md:h-10 md:w-10 md:rounded-2xl"
      >
        <MapPin className="h-4 w-4 md:h-5 md:w-5" />
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[11px] font-bold tracking-tight text-[var(--color-ink)] sm:text-xs md:text-sm">
            Peta Perekonomian NU Sidoarjo
          </span>
          <span className="text-[10px] font-medium text-[var(--color-secondary)] md:text-xs">
            PCNU &amp; LPNU
          </span>
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label="Beranda Peta Perekonomian NU Sidoarjo"
      className="inline-flex min-h-9 items-center rounded-xl transition-opacity hover:opacity-90 md:min-h-11"
    >
      {content}
    </Link>
  );
}
