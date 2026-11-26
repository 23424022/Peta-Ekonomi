"use client";

import * as React from "react";
import { Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BusinessPhoto } from "@/types/database";

export function BusinessGallery({
  businessName,
  photos,
}: {
  businessName: string;
  photos: BusinessPhoto[];
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const safePhotos = photos.slice(0, 3);
  const current = safePhotos[activeIndex] ?? safePhotos[0];

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  if (!current) {
    return (
      <div className="glass-surface flex aspect-[16/10] items-center justify-center rounded-2xl text-xs text-[var(--color-ink-muted)]">
        Foto usaha belum tersedia.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="glass-surface relative overflow-hidden rounded-2xl">
        <div className="relative aspect-[16/10] w-full bg-[var(--color-soft-tint)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.public_url}
            alt={`${businessName} — Foto ${activeIndex + 1}`}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Perbesar foto usaha"
            className="glass-panel absolute right-3 bottom-3 inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--color-ink)] hover:bg-white cursor-pointer"
          >
            <Expand className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            Perbesar
          </button>
        </div>
      </div>

      {safePhotos.length > 1 && (
        <div className="grid grid-cols-3 gap-2">
          {safePhotos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "overflow-hidden rounded-xl border-2 transition-all cursor-pointer",
                idx === activeIndex
                  ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20"
                  : "border-transparent opacity-80 hover:opacity-100"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.public_url}
                alt={`${businessName} thumbnail ${idx + 1}`}
                className="aspect-[16/10] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau foto ${businessName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Tutup pratinjau foto"
            className="glass-panel fixed top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.public_url}
            alt={`${businessName} — Pratinjau penuh`}
            className="max-h-[85dvh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
