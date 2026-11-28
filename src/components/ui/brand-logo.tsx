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
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-sm ring-1 ring-white/40 md:h-9 md:w-9 md:rounded-xl"
      >
        <MapPin className="h-4 w-4 md:h-[18px] md:w-[18px]" />
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-[11px] font-bold leading-[1.2] tracking-tight text-[var(--color-ink)] sm:text-xs md:text-[13px]">
            Peta Perekonomian NU Sidoarjo
          </span>
          <span className="mt-0.5 text-[10px] font-medium leading-tight text-[var(--color-secondary)]">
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
