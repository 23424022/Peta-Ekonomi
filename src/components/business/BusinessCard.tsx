import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import {
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { CategoryIcon } from "@/components/ui/category-icon";
import { NU_AFFILIATION_LABELS, cn } from "@/lib/utils";
import type { PublicBusinessMapItem } from "@/types/database";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

function isOptimizableImageSrc(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const parsed = new URL(src);
    if (parsed.protocol !== "https:") return false;
    return (
      parsed.hostname.endsWith(".supabase.co") ||
      parsed.hostname === "lh3.googleusercontent.com"
    );
  } catch {
    return false;
  }
}

/**
 * Card usaha seragam & berkarakter untuk Rekomendasi (beranda) dan Direktori.
 * Bila carouselMobile=true, mobile (< md) memakai kartu mini 220px untuk horizontal carousel.
 */
export function BusinessCard({
  business,
  showPhoto = true,
  verified = true,
  carouselMobile = false,
  footerExtra,
  className,
}: {
  business: PublicBusinessMapItem;
  showPhoto?: boolean;
  verified?: boolean;
  carouselMobile?: boolean;
  footerExtra?: React.ReactNode;
  className?: string;
}) {
  const color = HEX_COLOR.test(business.category.marker_color)
    ? business.category.marker_color
    : "#145c46";

  const location = `${business.village.name}, Kec. ${business.district.name}`;
  const compactStatusLabel = NU_AFFILIATION_LABELS[business.nu_affiliation];

  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05),0_10px_24px_-16px_rgba(15,23,42,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#145c46]/35 hover:shadow-lg",
        carouselMobile &&
          "w-[76vw] max-w-[320px] shrink-0 snap-start sm:w-[320px] md:w-auto md:max-w-none",
        className
      )}
    >
      {showPhoto && (
        <div
          className={cn(
            "relative w-full shrink-0 overflow-hidden bg-slate-100",
            carouselMobile ? "h-24 md:h-auto md:aspect-[16/10]" : "aspect-[21/10] sm:aspect-[16/10]"
          )}
        >
          {business.primary_photo_url ? (
            <>
              {isOptimizableImageSrc(business.primary_photo_url) ? (
                <Image
                  src={business.primary_photo_url}
                  alt={business.name}
                  fill
                  sizes={
                    carouselMobile
                      ? "(max-width: 768px) 76vw, (max-width: 1200px) 50vw, 33vw"
                      : "(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  }
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={business.primary_photo_url}
                  alt={business.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b271e]/50 via-[#0b271e]/8 to-transparent"
              />
            </>
          ) : (
            <div
              className="relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${color}14 0%, #f1f5f9 55%, ${color}20 100%)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `radial-gradient(${color}35 1px, transparent 1px)`,
                  backgroundSize: "16px 16px",
                }}
              />
              <span
                className={cn(
                  "relative flex items-center justify-center rounded-2xl text-white transition-transform duration-200 group-hover:scale-105",
                  carouselMobile ? "h-10 w-10 md:h-13 md:w-13" : "h-12 w-12 sm:h-13 sm:w-13"
                )}
                style={{
                  backgroundColor: color,
                  boxShadow: `0 10px 22px -6px ${color}75`,
                }}
              >
                <CategoryIcon
                  name={business.category.icon_name}
                  className={carouselMobile ? "h-5 w-5 md:h-6 md:w-6" : "h-6 w-6"}
                />
              </span>
            </div>
          )}

          {/* Badge kecil status di pojok gambar khusus mobile carousel */}
          {carouselMobile && (
            <span
              className={cn(
                "absolute top-2 right-2 inline-block max-w-[120px] truncate rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur-md md:hidden",
                business.nu_affiliation === "MITRA_NON_NU"
                  ? "border border-slate-200 bg-white/95 text-slate-700"
                  : "bg-[#064E3B]/92 text-white"
              )}
            >
              {compactStatusLabel}
            </span>
          )}

          <span
            className={cn(
              "absolute top-2.5 left-2.5 items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#0e211a] shadow-xs backdrop-blur-md",
              carouselMobile ? "hidden max-w-[calc(100%-6.5rem)] md:inline-flex" : "inline-flex max-w-[calc(100%-6.5rem)]"
            )}
          >
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
              style={{ color }}
            >
              <CategoryIcon
                name={business.category.icon_name}
                className="h-3.5 w-3.5"
              />
            </span>
            <span className="truncate">{business.category.name}</span>
          </span>

          {verified && (
            <span
              className={cn(
                "absolute top-2.5 right-2.5 items-center gap-1 rounded-full bg-[#145c46]/92 px-2 py-1 text-[11px] font-semibold text-white shadow-xs backdrop-blur-md",
                carouselMobile ? "hidden md:inline-flex" : "inline-flex"
              )}
            >
              <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Resmi</span>
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          carouselMobile ? "gap-1 p-2.5 md:gap-2 md:p-4" : "gap-2 p-3.5 sm:p-4"
        )}
      >
        {!showPhoto && (
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: color }}
              >
                <CategoryIcon
                  name={business.category.icon_name}
                  className="h-3.5 w-3.5"
                />
              </span>
              <span className="truncate">{business.category.name}</span>
            </span>
            {verified && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-[var(--color-primary)]"
                aria-label="Terverifikasi"
              />
            )}
          </div>
        )}

        {carouselMobile && showPhoto && (
          <p className="truncate text-[10px] font-semibold text-[var(--color-primary)] md:hidden">
            {business.category.name}
          </p>
        )}

        <h3
          className={cn(
            "font-display truncate tracking-tight text-[#0e211a]",
            carouselMobile ? "text-sm font-semibold md:text-base md:font-bold" : "text-[15px] font-bold sm:text-base"
          )}
        >
          <Link
            href={`/usaha/${business.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {business.name}
          </Link>
        </h3>

        <div className={cn("flex-wrap items-center gap-1.5", carouselMobile ? "hidden md:flex" : "flex")}>
          {business.institutional_affiliation ? (
            <InstitutionalAffiliationBadge
              affiliation={business.institutional_affiliation}
              className="max-w-full truncate"
            />
          ) : (
            <NuAffiliationBadge
              affiliation={business.nu_affiliation}
              className="max-w-full truncate"
            />
          )}
        </div>

        <p
          className={cn(
            "text-[13px] leading-5 text-[#445b53] sm:text-sm",
            carouselMobile ? "hidden md:line-clamp-2 md:min-h-[2.5rem]" : "line-clamp-2 min-h-[2.5rem]"
          )}
        >
          {business.short_description}
        </p>

        {footerExtra && <div className="relative z-10 pt-0.5">{footerExtra}</div>}
      </div>

      <div
        className={cn(
          "mt-auto flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70",
          carouselMobile ? "px-2.5 py-2 md:px-4 md:py-2.5" : "px-3.5 py-2.5 sm:px-4"
        )}
      >
        <span
          className={cn(
            "inline-flex min-w-0 items-center gap-1 font-medium text-[#3b524a]",
            carouselMobile ? "text-[11px] md:text-xs" : "text-xs"
          )}
        >
          <MapPin
            className="h-3 w-3 shrink-0 text-[var(--color-primary)] md:h-3.5 md:w-3.5"
            aria-hidden="true"
          />
          <span className="truncate">{location}</span>
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center font-semibold text-[#145c46]",
            carouselMobile
              ? "text-[11px] md:rounded-lg md:bg-[#145c46]/10 md:px-2.5 md:py-1 md:text-xs md:group-hover:bg-[#145c46] md:group-hover:text-white md:transition-colors"
              : "rounded-lg bg-[#145c46]/10 px-2.5 py-1 text-xs transition-colors group-hover:bg-[#145c46] group-hover:text-white"
          )}
        >
          Detail &rarr;
        </span>
      </div>
    </article>
  );
}
