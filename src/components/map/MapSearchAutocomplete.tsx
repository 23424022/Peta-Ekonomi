"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowUpLeft,
  Clock,
  Compass,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/utils";
import type { District, PublicBusinessMapItem } from "@/types/database";

const RECENT_STORAGE_KEY = "peta_nu_recent_searches";
const MAX_RECENT = 5;

function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (!clean || typeof window === "undefined") return readRecentSearches();
  const prev = readRecentSearches();
  const next = [
    clean,
    ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan kuota storage
  }
  return next;
}

function renderHighlightedText(text: string, query: string) {
  const q = query.trim();
  if (!q) return <span className="font-semibold text-[var(--color-ink)]">{text}</span>;

  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQ);

  if (idx === -1) {
    return <span className="font-semibold text-[var(--color-ink)]">{text}</span>;
  }

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);

  return (
    <span className="text-[var(--color-ink-muted)]">
      {before}
      <strong className="font-bold text-[var(--color-ink)]">{match}</strong>
      {after}
    </span>
  );
}

type AutocompleteRow =
  | { kind: "recent"; id: string; term: string }
  | { kind: "business"; id: string; business: PublicBusinessMapItem }
  | { kind: "district"; id: string; district: District }
  | { kind: "query"; id: string; term: string };

interface MapSearchAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  businesses: PublicBusinessMapItem[];
  districts: District[];
  onSelectBusiness: (business: PublicBusinessMapItem) => void;
  onSelectDistrict: (district: District) => void;
  onSubmitSearch?: (query: string) => void;
  placeholder?: string;
  variant?: "desktop" | "mobile" | "hero";
  ariaLabel?: string;
}

export function MapSearchAutocomplete({
  value,
  onChange,
  businesses,
  districts,
  onSelectBusiness,
  onSelectDistrict,
  onSubmitSearch,
  placeholder = "Cari usaha, kampus, rumah sakit, atau kecamatan NU...",
  variant = "desktop",
  ariaLabel = "Cari usaha atau wilayah NU Sidoarjo",
}: MapSearchAutocompleteProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listboxId = React.useId();

  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);

  React.useEffect(() => {
    setRecentSearches(readRecentSearches());
  }, []);

  React.useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const trimmed = value.trim();
  const qLower = trimmed.toLowerCase();

  const matchingRecent = React.useMemo(() => {
    if (!qLower) return recentSearches.slice(0, 3);
    return recentSearches
      .filter((term) => term.toLowerCase().includes(qLower))
      .slice(0, 2);
  }, [recentSearches, qLower]);

  const matchingBusinesses = React.useMemo(() => {
    if (!qLower) {
      return businesses.slice(0, 4);
    }
    const scored = businesses
      .map((b) => {
        const nameLower = b.name.toLowerCase();
        const catLower = b.category.name.toLowerCase();
        const distLower = b.district.name.toLowerCase();
        const vilLower = b.village.name.toLowerCase();
        const descLower = (b.short_description ?? "").toLowerCase();

        let score = 0;
        if (nameLower.startsWith(qLower)) score = 5;
        else if (nameLower.includes(qLower)) score = 4;
        else if (vilLower.includes(qLower) || distLower.includes(qLower)) score = 3;
        else if (catLower.includes(qLower)) score = 2;
        else if (descLower.includes(qLower)) score = 1;

        return { b, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 6).map((x) => x.b);
  }, [businesses, qLower]);

  const matchingDistricts = React.useMemo(() => {
    if (!qLower) return [];
    return districts
      .filter((d) => d.name.toLowerCase().includes(qLower))
      .slice(0, 3);
  }, [districts, qLower]);

  const rows = React.useMemo<AutocompleteRow[]>(() => {
    const list: AutocompleteRow[] = [];

    for (const term of matchingRecent) {
      list.push({ kind: "recent", id: `rec-${term}`, term });
    }
    for (const biz of matchingBusinesses) {
      list.push({ kind: "business", id: `biz-${biz.id}`, business: biz });
    }
    if (trimmed) {
      list.push({ kind: "query", id: `query-${trimmed}`, term: trimmed });
    }
    for (const dist of matchingDistricts) {
      list.push({ kind: "district", id: `dist-${dist.id}`, district: dist });
    }

    return list;
  }, [matchingRecent, matchingBusinesses, matchingDistricts, trimmed]);

  const handleSelectRow = (row: AutocompleteRow) => {
    if (row.kind === "recent") {
      setRecentSearches(saveRecentSearch(row.term));
      onChange(row.term);
      setOpen(false);
      setActiveIndex(-1);
      onSubmitSearch?.(row.term);
      return;
    }

    if (row.kind === "business") {
      setRecentSearches(saveRecentSearch(row.business.name));
      onChange(row.business.name);
      setOpen(false);
      setActiveIndex(-1);
      onSelectBusiness(row.business);
      return;
    }

    if (row.kind === "district") {
      setRecentSearches(saveRecentSearch(`Kecamatan ${row.district.name}`));
      onChange("");
      setOpen(false);
      setActiveIndex(-1);
      onSelectDistrict(row.district);
      return;
    }

    setRecentSearches(saveRecentSearch(row.term));
    setOpen(false);
    setActiveIndex(-1);
    onSubmitSearch?.(row.term);
  };

  const handleClearRecent = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // abaikan
    }
    setRecentSearches([]);
  };

  const handleInsertText = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    onChange(text);
    setOpen(true);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (rows.length > 0) {
        setActiveIndex((prev) => (prev + 1) % rows.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rows.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? rows.length - 1 : prev - 1));
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && rows[activeIndex]) {
        handleSelectRow(rows[activeIndex]);
      } else if (trimmed) {
        setRecentSearches(saveRecentSearch(trimmed));
        setOpen(false);
        setActiveIndex(-1);
        if (matchingBusinesses.length === 1) {
          onSelectBusiness(matchingBusinesses[0]);
        } else {
          onSubmitSearch?.(trimmed);
        }
      }
    }
  };

  const isMobile = variant === "mobile";
  const isHero = variant === "hero";

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={cn(
          "flex items-center transition-all",
          isMobile
            ? "h-9 rounded-xl border border-white/95 bg-white/92 shadow-sm backdrop-blur-md"
            : isHero
            ? "h-9 rounded-xl border border-white/90 bg-white/92 shadow-[0_10px_28px_-10px_rgba(17,62,48,0.18)] backdrop-blur-md focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/18 md:h-11 md:rounded-2xl"
            : "glass-input h-10 rounded-xl bg-white/85 focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/18 sm:h-11"
        )}
      >
        {isMobile && open ? (
          <button
            type="button"
            suppressHydrationWarning
            aria-label="Tutup saran pencarian"
            onClick={() => {
              setOpen(false);
              setActiveIndex(-1);
            }}
            className="flex h-full w-9 shrink-0 cursor-pointer items-center justify-center text-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <Search
            className={cn(
              "pointer-events-none shrink-0 text-[var(--color-secondary)]",
              isMobile ? "ml-3 h-4 w-4" : isHero ? "ml-2.5 h-3.5 w-3.5 md:ml-3.5 md:h-4 md:w-4" : "ml-3.5 h-4 w-4"
            )}
            aria-hidden="true"
          />
        )}

        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-expanded={open}
          aria-label={ariaLabel}
          suppressHydrationWarning
          placeholder={placeholder}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-[var(--color-ink)] placeholder:text-slate-400 focus:outline-none",
            isMobile ? "px-2.5 text-xs" : isHero ? "px-2 text-xs md:px-2.5 md:text-sm" : "px-2.5 text-xs sm:text-sm"
          )}
        />

        {value.length > 0 && (
          <button
            type="button"
            suppressHydrationWarning
            aria-label="Hapus pencarian"
            onClick={() => {
              onChange("");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            className="mr-1.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-[var(--color-ink)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Dropdown Autocomplete ala Google Maps */}
      {open && rows.length > 0 && (
        <div
          id={listboxId}
          role="listbox"
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-white/95 bg-white/96 shadow-[0_20px_44px_-12px_rgba(17,62,48,0.26)] backdrop-blur-xl",
            isMobile && "max-h-[58dvh] overflow-y-auto",
            !isMobile && "max-h-[380px] overflow-y-auto"
          )}
        >
          {!trimmed && recentSearches.length > 0 && (
            <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink-muted)]">
              <span>Pencarian Terakhir</span>
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleClearRecent}
                className="cursor-pointer text-[var(--color-primary)] hover:underline"
              >
                Hapus
              </button>
            </div>
          )}

          {!trimmed && recentSearches.length === 0 && (
            <div className="flex items-center gap-1.5 border-b border-slate-100 px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Rekomendasi Lembaga &amp; Usaha NU Sidoarjo</span>
            </div>
          )}

          <div className="divide-y divide-slate-100/90">
            {rows.map((row, idx) => {
              const isHighlighted = idx === activeIndex;

              if (row.kind === "recent") {
                return (
                  <div
                    key={row.id}
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => handleSelectRow(row)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 px-3 py-2.5 transition-colors",
                      isHighlighted
                        ? "bg-[var(--color-soft-tint)]"
                        : "hover:bg-[#f4faf7]"
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 text-xs font-medium text-[var(--color-ink)]">
                      <p className="truncate">{renderHighlightedText(row.term, value)}</p>
                    </div>
                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label={`Isi pencarian ${row.term}`}
                      onClick={(e) => handleInsertText(e, row.term)}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-[var(--color-primary)]"
                    >
                      <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              }

              if (row.kind === "business") {
                const biz = row.business;
                const safeColor = /^#[0-9A-Fa-f]{6}$/.test(biz.category.marker_color)
                  ? biz.category.marker_color
                  : "#1F6E55";

                return (
                  <div
                    key={row.id}
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => handleSelectRow(row)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 px-3 py-2.5 transition-colors",
                      isHighlighted
                        ? "bg-[var(--color-soft-tint)]"
                        : "hover:bg-[#f4faf7]"
                    )}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                      style={{ backgroundColor: safeColor }}
                    >
                      <CategoryIcon
                        name={biz.category.icon_name}
                        className="h-4 w-4"
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs leading-snug">
                        {renderHighlightedText(biz.name, value)}
                      </p>
                      <p className="truncate text-xs text-[var(--color-ink-muted)]">
                        {biz.village.name}, Kec. {biz.district.name}, Sidoarjo ·{" "}
                        {biz.category.name}
                      </p>
                    </div>

                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label={`Masukkan ${biz.name} ke pencarian`}
                      onClick={(e) => handleInsertText(e, biz.name)}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-[var(--color-primary)]"
                    >
                      <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              }

              if (row.kind === "district") {
                return (
                  <div
                    key={row.id}
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => handleSelectRow(row)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 px-3 py-2.5 transition-colors",
                      isHighlighted
                        ? "bg-[var(--color-soft-tint)]"
                        : "hover:bg-[#f4faf7]"
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs leading-snug">
                        {renderHighlightedText(`Kecamatan ${row.district.name}`, value)}
                      </p>
                      <p className="truncate text-xs text-[var(--color-ink-muted)]">
                        Fokus wilayah Kecamatan {row.district.name}, Kab. Sidoarjo
                      </p>
                    </div>
                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label={`Masukkan Kecamatan ${row.district.name}`}
                      onClick={(e) =>
                        handleInsertText(e, `Kecamatan ${row.district.name}`)
                      }
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-[var(--color-primary)]"
                    >
                      <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={row.id}
                  role="option"
                  aria-selected={isHighlighted}
                  onClick={() => handleSelectRow(row)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 bg-[#f8fcfa] px-3 py-2.5 transition-colors",
                    isHighlighted
                      ? "bg-[var(--color-soft-tint)]"
                      : "hover:bg-[var(--color-soft-tint)]/70"
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[var(--color-ink)]">
                      &ldquo;{row.term}&rdquo;
                    </p>
                    <p className="truncate text-xs font-medium text-[var(--color-primary)]">
                      Tampilkan semua hasil di Peta Sidoarjo
                    </p>
                  </div>
                  <ArrowUpLeft
                    className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {open && trimmed.length > 0 && rows.length === 0 && (
        <div className="absolute inset-x-0 top-full z-50 mt-1.5 rounded-2xl border border-white/95 bg-white/96 p-4 text-center shadow-xl backdrop-blur-xl">
          <p className="text-xs font-bold text-[var(--color-ink)]">
            Tidak ada usaha yang cocok dengan &ldquo;{trimmed}&rdquo;
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Coba kata kunci lain seperti UNUSIDA, RSI Siti Hajar, BMT, atau nama kecamatan.
          </p>
        </div>
      )}
    </div>
  );
}
