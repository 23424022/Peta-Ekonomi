import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import {
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/utils";
import type { PublicBusinessMapItem } from "@/types/database";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

/**
 * Card usaha seragam & berkarakter untuk Rekomendasi (beranda) dan Direktori.
 * Mobile & Desktop memakai cover visual + header kategori + footer bar bernuansa Zamrud Teduh.
 */
export function BusinessCard({
  business,
  showPhoto = true,
  verified = true,
  footerExtra,
  className,
}: {
  business: PublicBusinessMapItem;
  showPhoto?: boolean;
  verified?: boolean;
  footerExtra?: React.ReactNode;
  className?: string;
}) {
  const color = HEX_COLOR.test(business.category.marker_color)
    ? business.category.marker_color
    : "#145c46";

  const location = `${business.village.name}, Kec. ${business.district.name}`;

  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#c4d5cc] bg-[#f3f7f4] shadow-[0_2px_6px_rgba(10,42,32,0.06),0_12px_26px_-14px_rgba(10,42,32,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#145c46]/40 hover:shadow-lg",
        className
      )}
    >
      {showPhoto && (
        <div className="relative aspect-[21/10] w-full shrink-0 overflow-hidden bg-[#e3eee8] sm:aspect-[16/10]">
          {business.primary_photo_url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={business.primary_photo_url}
                alt={business.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b271e]/50 via-[#0b271e]/8 to-transparent"
              />
            </>
          ) : (
            <div
              className="relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${color}1f 0%, #e7f0eb 55%, ${color}30 100%)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  backgroundImage: `radial-gradient(${color}35 1px, transparent 1px)`,
                  backgroundSize: "16px 16px",
                }}
              />
              <span
                className="relative flex h-12 w-12 items-center justify-center rounded-2xl text-white transition-transform duration-200 group-hover:scale-105 sm:h-13 sm:w-13"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 10px 22px -6px ${color}75`,
                }}
              >
                <CategoryIcon
                  name={business.category.icon_name}
                  className="h-6 w-6"
                />
              </span>
            </div>
          )}

          <span className="absolute top-2.5 left-2.5 inline-flex max-w-[calc(100%-6.5rem)] items-center gap-1.5 rounded-full border border-[#c4d5cc] bg-[#f3f7f4]/95 px-2.5 py-1 text-xs font-semibold text-[#0e211a] shadow-xs backdrop-blur-md">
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
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#145c46]/92 px-2 py-1 text-[11px] font-semibold text-white shadow-xs backdrop-blur-md">
              <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Resmi</span>
            </span>
          )}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3.5 sm:p-4">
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

        <h3 className="font-display line-clamp-1 text-[15px] font-bold tracking-tight text-[#0e211a] sm:text-base">
          <Link
            href={`/usaha/${business.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {business.name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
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

        <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-[#445b53] sm:text-sm">
          {business.short_description}
        </p>

        {footerExtra && <div className="relative z-10 pt-0.5">{footerExtra}</div>}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#d0dfd7] bg-[#e6efe9]/75 px-3.5 py-2.5 sm:px-4">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#3b524a]">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <span className="truncate">{location}</span>
        </span>
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#145c46]/10 px-2.5 py-1 text-xs font-semibold text-[#145c46] transition-colors group-hover:bg-[#145c46] group-hover:text-white"
        >
          Detail &rarr;
        </span>
      </div>
    </article>
  );
}
