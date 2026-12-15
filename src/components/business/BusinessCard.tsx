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
 * Card usaha seragam untuk Rekomendasi (beranda) dan Direktori.
 * Hierarki: kategori + afiliasi (atas, subtle) -> nama usaha (fokus) ->
 * deskripsi 2 baris -> lokasi & tombol Detail (bawah).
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

  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md",
        className
      )}
    >
      {showPhoto && (
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-emerald-50">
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
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/90"
                style={{ color }}
              >
                <CategoryIcon name={business.category.icon_name} className="h-6 w-6" />
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {/* Baris atas: kategori + afiliasi/verifikasi (subtle) */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50">
              <CategoryIcon name={business.category.icon_name} className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">{business.category.name}</span>
          </span>
          <span className="flex min-w-0 shrink items-center justify-end gap-1">
            {business.institutional_affiliation ? (
              <InstitutionalAffiliationBadge
                affiliation={business.institutional_affiliation}
                className="max-w-[9.5rem] truncate"
              />
            ) : (
              <NuAffiliationBadge
                affiliation={business.nu_affiliation}
                className="max-w-[9.5rem] truncate"
              />
            )}
            {verified && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-label="Terverifikasi"
              />
            )}
          </span>
        </div>

        <h3 className="line-clamp-1 text-base font-semibold capitalize tracking-tight text-slate-900">
          {business.name.toLowerCase()}
        </h3>

        <p className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-slate-600">
          {business.short_description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
          <span className="inline-flex min-w-0 items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span className="truncate">
              {business.village.name}, Kec. {business.district.name}
            </span>
          </span>
          <Link
            href={`/usaha/${business.id}`}
            className="inline-flex h-8 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold text-emerald-700 transition-colors after:absolute after:inset-0 hover:bg-emerald-50"
          >
            Detail &rarr;
          </Link>
        </div>

        {footerExtra && <div className="relative z-10">{footerExtra}</div>}
      </div>
    </article>
  );
}
