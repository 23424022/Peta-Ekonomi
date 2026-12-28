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
  const innerContent = (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-2 md:gap-2.5",
        !href && className
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#196b52] to-[#0f4736] text-white shadow-sm ring-1 ring-[#d4a84f]/30 md:h-9 md:w-9 md:rounded-xl"
      >
        <MapPin className="h-3.5 w-3.5 md:h-[18px] md:w-[18px]" />
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-display text-[13px] font-bold leading-tight tracking-[-0.015em] text-[var(--color-ink)] md:text-[15px]">
            Peta Perekonomian NU Sidoarjo
          </span>
          <span className="text-[10px] font-medium leading-tight tracking-wide text-[var(--color-secondary)] md:mt-0.5 md:text-xs">
            PCNU &amp; LPNU
          </span>
        </span>
      )}
    </span>
  );

  if (!href) {
    return innerContent;
  }

  return (
    <Link
      href={href}
      aria-label="Beranda Peta Perekonomian NU Sidoarjo"
      className={cn(
        "inline-flex min-h-9 min-w-0 max-w-full items-center rounded-xl transition-opacity hover:opacity-90 md:min-h-10",
        className
      )}
    >
      {innerContent}
    </Link>
  );
}
