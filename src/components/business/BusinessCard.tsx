import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import {
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { CategoryIcon } from "@/components/ui/category-icon";
import { INSTITUTIONAL_AFFILIATION_LABELS } from "@/lib/data/lpnu-taxonomy";
import { NU_AFFILIATION_LABELS, cn } from "@/lib/utils";
import type { PublicBusinessMapItem } from "@/types/database";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

/**
 * Card usaha seragam untuk Rekomendasi (beranda) dan Direktori.
 * Mobile (< sm): list card horizontal ringkas (thumbnail 80px + meta, nama, lokasi).
 * Desktop (sm+): kartu vertikal (foto 16:10 -> nama -> afiliasi -> deskripsi
 * -> lokasi & tombol Detail). Seluruh card bisa diklik lewat link di judul.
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
    : "#047857";

  const location = `${business.village.name}, Kec. ${business.district.name}`;
  const affiliationLabel = business.institutional_affiliation
    ? INSTITUTIONAL_AFFILIATION_LABELS[business.institutional_affiliation] ??
      business.institutional_affiliation
    : NU_AFFILIATION_LABELS[business.nu_affiliation];

  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-row items-center gap-3 overflow-hidden rounded-2xl border border-[#D5DFD9] bg-[#F9FBF9] p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-[#047857]/35 hover:shadow-md sm:flex-col sm:items-stretch sm:gap-0 sm:p-0 sm:hover:-translate-y-0.5",
        className
      )}
    >
      {showPhoto && (
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#E4EFE9] sm:aspect-[16/10] sm:h-auto sm:w-full sm:rounded-none">
          {business.primary_photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.primary_photo_url}
              alt={business.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className="flex h-full items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${color}14 0%, ${color}33 100%)`,
              }}
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F9FBF9]/90 sm:h-12 sm:w-12 sm:rounded-xl"
                style={{ color }}
              >
                <CategoryIcon
                  name={business.category.icon_name}
                  className="h-5 w-5 sm:h-6 sm:w-6"
                />
              </span>
            </div>
          )}
          <span className="absolute top-2.5 left-2.5 hidden max-w-[calc(100%-1.25rem)] items-center gap-1.5 rounded-full border border-[#D5DFD9] bg-[#F9FBF9]/95 px-2.5 py-1 text-xs font-semibold text-[#047857] shadow-xs backdrop-blur-md sm:inline-flex">
            <CategoryIcon
              name={business.category.icon_name}
              className="h-3.5 w-3.5 shrink-0"
            />
            <span className="truncate">{business.category.name}</span>
          </span>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-2 sm:p-4">
        {/* Baris meta: selalu tampil di mobile; di desktop hanya bila tanpa foto */}
        <p
          className={cn(
            "line-clamp-1 text-[11px] font-medium text-[#047857] sm:text-xs",
            showPhoto && "sm:hidden"
          )}
        >
          {business.category.name}
          {affiliationLabel ? ` · ${affiliationLabel}` : ""}
        </p>

        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-semibold capitalize tracking-tight text-slate-900 sm:text-[15px]">
            <Link
              href={`/usaha/${business.id}`}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {business.name}
            </Link>
          </h3>
          {verified && (
            <BadgeCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
              aria-label="Terverifikasi"
            />
          )}
        </div>

        <p className="line-clamp-1 text-[11px] text-slate-500 sm:hidden">
          {location}
        </p>

        <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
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

        <p className="hidden line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-slate-600 sm:block">
          {business.short_description}
        </p>

        <div className="mt-auto hidden items-center justify-between gap-2 border-t border-[#D5DFD9] pt-2.5 sm:flex">
          <span className="inline-flex min-w-0 items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </span>
          <span
            aria-hidden="true"
            className="inline-flex h-8 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold text-[#047857] transition-colors group-hover:bg-[#E4EFE9] group-hover:text-[#065F46]"
          >
            Detail &rarr;
          </span>
        </div>

        {footerExtra && <div className="relative z-10 mt-1.5 sm:mt-0">{footerExtra}</div>}
      </div>
    </article>
  );
}
