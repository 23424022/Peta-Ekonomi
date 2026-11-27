"use client";

import * as React from "react";
import { ChevronDown, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Village } from "@/types/database";

export interface SearchableVillageComboboxProps {
  villages: Village[];
  value: string;
  onChange: (villageId: string) => void;
  districtName?: string | null;
  disabled?: boolean;
  loading?: boolean;
  allowAll?: boolean;
  allLabel?: string;
  required?: boolean;
  ariaLabel?: string;
  error?: string;
  id?: string;
}

function formatVillageLabel(village: Village): string {
  return village.type === "KELURAHAN"
    ? `Kel. ${village.name}`
    : `Desa ${village.name}`;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQuery = cleanQuery.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-extrabold text-[var(--color-primary)]">
        {text.slice(idx, idx + cleanQuery.length)}
      </strong>
      {text.slice(idx + cleanQuery.length)}
    </>
  );
}

export function SearchableVillageCombobox({
  villages,
  value,
  onChange,
  districtName = null,
  disabled = false,
  loading = false,
  allowAll = false,
  allLabel = "Semua Desa / Kelurahan",
  required = false,
  ariaLabel = "Cari dan pilih desa atau kelurahan",
  error,
  id,
}: SearchableVillageComboboxProps) {
  const generatedId = React.useId();
  const inputId = id ?? `${generatedId}-input`;
  const listboxId = `${generatedId}-listbox`;

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const selectedVillage = React.useMemo(
    () => villages.find((v) => v.id === value) ?? null,
    [villages, value]
  );

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  // Tutup dropdown ketika nilai atau kecamatan berubah dari luar
  React.useEffect(() => {
    setQuery("");
    setOpen(false);
    setHighlightedIndex(0);
  }, [value, villages]);

  // Tutup saat klik di luar
  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredVillages = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return villages;
    return villages.filter((v) => {
      const fullLabel = formatVillageLabel(v).toLowerCase();
      return (
        v.name.toLowerCase().includes(q) || fullLabel.includes(q)
      );
    });
  }, [villages, query]);

  const optionCount = (allowAll && !query.trim() ? 1 : 0) + filteredVillages.length;

  React.useEffect(() => {
    setHighlightedIndex(0);
  }, [query, open]);

  const isDisabled = disabled || loading;

  const placeholderText = disabled
    ? "Pilih kecamatan terlebih dahulu"
    : loading
    ? "Memuat daftar desa..."
    : districtName
    ? `Ketik nama desa di Kec. ${districtName} (${villages.length})...`
    : `Ketik nama desa/kelurahan (${villages.length})...`;

  const displayValue = open
    ? query
    : selectedVillage
    ? formatVillageLabel(selectedVillage)
    : allowAll && !value
    ? query
    : "";

  const handleSelect = (villageId: string) => {
    onChange(villageId);
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isDisabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (optionCount > 0) {
        setHighlightedIndex((prev) => (prev + 1) % optionCount);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (optionCount > 0) {
        setHighlightedIndex((prev) => (prev - 1 + optionCount) % optionCount);
      }
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      const hasAllOption = allowAll && !query.trim();
      if (hasAllOption && highlightedIndex === 0) {
        handleSelect("");
        return;
      }
      const targetIdx = hasAllOption ? highlightedIndex - 1 : highlightedIndex;
      const target = filteredVillages[targetIdx];
      if (target) {
        handleSelect(target.id);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  const hasClearable = Boolean(value || query);

  return (
    <div ref={containerRef} className="relative w-full">
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--color-primary)]/75"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          disabled={isDisabled}
          suppressHydrationWarning
          value={displayValue}
          placeholder={placeholderText}
          onFocus={() => {
            if (!isDisabled) {
              setOpen(true);
            }
          }}
          onClick={() => {
            if (!isDisabled && !open) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "glass-input min-h-11 w-full rounded-xl py-2 pr-14 pl-9 text-xs text-[var(--color-ink)] placeholder:text-slate-400 transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm",
            error && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
          )}
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {hasClearable && !isDisabled && (
            <button
              type="button"
              suppressHydrationWarning
              aria-label="Hapus pilihan desa"
              onClick={() => {
                onChange("");
                setQuery("");
                setOpen(true);
                inputRef.current?.focus();
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={isDisabled}
            suppressHydrationWarning
            aria-label={open ? "Tutup daftar desa" : "Buka daftar desa"}
            onClick={() => {
              if (isDisabled) return;
              setOpen((prev) => !prev);
              if (!open) inputRef.current?.focus();
            }}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-150",
                open && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}

      {open && !isDisabled && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`Daftar desa dan kelurahan${
            districtName ? ` di Kecamatan ${districtName}` : ""
          }`}
          className="absolute z-50 mt-1.5 max-h-56 w-full overflow-y-auto rounded-2xl border border-emerald-900/15 bg-white/98 p-1.5 shadow-[0_14px_34px_-10px_rgba(17,62,48,0.24)] backdrop-blur-xl"
        >
          {allowAll && !query.trim() && (
            <li
              role="option"
              aria-selected={!value}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect("");
              }}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                highlightedIndex === 0 || !value
                  ? "bg-[#edf5f1] text-[var(--color-primary)]"
                  : "text-[var(--color-ink)] hover:bg-slate-50"
              )}
            >
              <span>{allLabel}</span>
              <span className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                {villages.length} wilayah
              </span>
            </li>
          )}

          {filteredVillages.length === 0 ? (
            <li className="px-3 py-3 text-center text-xs text-[var(--color-ink-muted)]">
              Desa/kelurahan &ldquo;{query.trim()}&rdquo; tidak ditemukan
              {districtName ? ` di Kec. ${districtName}` : ""}.
            </li>
          ) : (
            filteredVillages.map((v, idx) => {
              const optionIdx = allowAll && !query.trim() ? idx + 1 : idx;
              const isHighlighted = highlightedIndex === optionIdx;
              const isSelected = v.id === value;
              return (
                <li
                  key={v.id}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(v.id);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors",
                    isSelected
                      ? "bg-[var(--color-primary)] font-semibold text-white"
                      : isHighlighted
                      ? "bg-[#edf5f1] text-[var(--color-ink)]"
                      : "text-[var(--color-ink)] hover:bg-slate-50"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MapPin
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isSelected ? "text-emerald-100" : "text-[var(--color-secondary)]"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {isSelected ? (
                        formatVillageLabel(v)
                      ) : (
                        <HighlightMatch text={formatVillageLabel(v)} query={query} />
                      )}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {v.type === "KELURAHAN" ? "Kel." : "Desa"}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
