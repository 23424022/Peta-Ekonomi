"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BusinessCard } from "@/components/business/BusinessCard";
import { cn } from "@/lib/utils";
import type { PublicBusinessMapItem } from "@/types/database";

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  "pendidikan-pelatihan": "Pendidikan",
  "lembaga-koperasi-nu": "Koperasi & BMT",
  "toko-kelontong-sembako": "Kelontong",
  "bengkel-otomotif": "Bengkel",
  "kesehatan-herbal": "Kesehatan",
  "pertanian-perikanan": "Pertanian",
  "pertanian-perikanan-olahan": "Pertanian",
  "kuliner-minuman": "Kuliner",
  "jasa-bangunan-properti": "Bangunan",
};

function getChipLabel(slug: string, name: string): string {
  return SHORT_CATEGORY_LABELS[slug] ?? name.split(/[\s,&/]+/)[0] ?? name;
}

export function HomepageExploreSection({
  businesses,
  isPrototypeMode,
}: {
  businesses: PublicBusinessMapItem[];
  isPrototypeMode: boolean;
}) {
  const [selectedSlug, setSelectedSlug] = React.useState<string>("all");

  const categoriesWithItems = React.useMemo(() => {
    const map = new Map<
      string,
      { slug: string; name: string; count: number }
    >();
    for (const biz of businesses) {
      const slug = biz.category.slug;
      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, { slug, name: biz.category.name, count: 1 });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [businesses]);

  const filteredBusinesses = React.useMemo(() => {
    if (selectedSlug === "all") {
      return businesses.slice(0, 6);
    }
    return businesses
      .filter((b) => b.category.slug === selectedSlug)
      .slice(0, 9);
  }, [businesses, selectedSlug]);

  const mapHref =
    selectedSlug === "all"
      ? "/peta"
      : `/peta?kategori=${encodeURIComponent(selectedSlug)}`;

  return (
    <section className="space-y-2.5 py-3.5 md:mt-10 md:space-y-4 md:py-0">
      <div className="space-y-2 px-4 md:space-y-3 md:px-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[13.5px] font-bold leading-snug tracking-tight text-[#0e211a] md:text-2xl">
            Jelajahi Usaha Terverifikasi
          </h2>
          <Link
            href={mapHref}
            className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/35 md:min-h-9 md:px-4 md:text-sm"
          >
            Lihat di Peta
            <ArrowRight className="h-3 w-3 md:h-4 md:w-4" aria-hidden="true" />
          </Link>
        </div>

        <p className="hidden text-sm text-[#445b53] md:block">
          {isPrototypeMode
            ? "Menampilkan direktori awal institusi dan unit usaha NU Kabupaten Sidoarjo."
            : "Filter cepat langsung di beranda berdasarkan bidang usaha warga NU yang sudah diverifikasi Admin LPNU."}
        </p>

        {categoriesWithItems.length > 1 && (
          <div
            role="tablist"
            aria-label="Filter kategori usaha"
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === "all"}
              onClick={() => setSelectedSlug("all")}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors md:px-3 md:py-1.5 md:text-xs",
                selectedSlug === "all"
                  ? "border-[#064E3B] bg-[#064E3B] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0e211a]"
              )}
            >
              Semua ({businesses.length})
            </button>
            {categoriesWithItems.map((cat) => {
              const active = selectedSlug === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSlug(cat.slug)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors md:px-3 md:py-1.5 md:text-xs",
                    active
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0e211a]"
                  )}
                >
                  {getChipLabel(cat.slug, cat.name)} ({cat.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-pl-4 pl-4 pr-4 pb-2 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
        {filteredBusinesses.map((biz) => (
          <BusinessCard key={biz.id} business={biz} carouselMobile />
        ))}
      </div>
    </section>
  );
}
