"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Compass, MapPin } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import {
  getSidoarjoSvgPath,
  projectSidoarjoLatLng,
} from "@/lib/maps/sidoarjo-boundary";
import { SIDOARJO_DISTRICTS } from "@/lib/sidoarjo-regions";
import type { PublicBusinessMapItem } from "@/types/database";

interface SidoarjoHeroVectorMapProps {
  businesses: PublicBusinessMapItem[];
  totalDistricts: number;
  darkSurface?: boolean;
}

const LABELED_DISTRICTS: Record<string, { dx: number; dy: number }> = {
  Tarik: { dx: 0, dy: -8 },
  Krian: { dx: -2, dy: -8 },
  Taman: { dx: -16, dy: -7 },
  Waru: { dx: 12, dy: -7 },
  Buduran: { dx: 18, dy: -6 },
  Sidoarjo: { dx: -12, dy: 12 },
  Porong: { dx: -14, dy: 12 },
  Sedati: { dx: 18, dy: 4 },
  Jabon: { dx: 16, dy: 10 },
};

const QUICK_CHIPS = [
  { href: "/peta?kecamatan=Waru", label: "Waru & Taman", primary: true },
  { href: "/peta?kecamatan=Krian", label: "Krian & Tarik", primary: true },
  { href: "/peta?kecamatan=Sidoarjo", label: "Sidoarjo & Candi", primary: false },
  { href: "/peta?kecamatan=Porong", label: "Porong & Jabon", primary: false },
];

export function SidoarjoHeroVectorMap({
  businesses,
  totalDistricts,
  darkSurface = false,
}: SidoarjoHeroVectorMapProps) {
  const [activeId, setActiveId] = React.useState<string | null>(
    businesses[0]?.id ?? null
  );
  const [isPaused, setIsPaused] = React.useState(false);

  React.useEffect(() => {
    if (isPaused || businesses.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = businesses.findIndex((b) => b.id === prev);
        const nextIdx = idx === -1 ? 0 : (idx + 1) % businesses.length;
        return businesses[nextIdx]?.id ?? null;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, businesses]);

  const sidoarjoPath = React.useMemo(() => getSidoarjoSvgPath(460, 276, 18), []);

  const activeBusiness = React.useMemo(
    () => businesses.find((b) => b.id === activeId) ?? businesses[0] ?? null,
    [businesses, activeId]
  );

  return (
    <div
      className="w-full min-w-0 max-w-full space-y-2 sm:space-y-2.5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div
        className={`relative w-full min-w-0 max-w-full overflow-hidden rounded-xl shadow-inner ${
          darkSurface
            ? "border border-white/15 bg-gradient-to-br from-[#EDF5F0] via-[#E4F0EA] to-[#D1E5DB]"
            : "border border-emerald-950/10 bg-gradient-to-br from-[#F6FBF8] via-[#ECF5F0] to-[#DCECE4]"
        }`}
      >
        <svg
          viewBox="0 0 460 276"
          role="img"
          aria-label="Peta Wilayah Kabupaten Sidoarjo dan Titik Usaha NU"
          className="block aspect-[460/276] w-full max-w-full select-none"
        >
          <defs>
            <linearGradient id="sidoarjoLand" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="65%" stopColor="#E8F3ED" stopOpacity="0.97" />
              <stop offset="100%" stopColor="#D2E8DC" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="maduraStrait" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E1F2EE" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#C1E3DC" stopOpacity="0.48" />
            </linearGradient>
            <filter id="sidoarjoShadow" x="-10%" y="-10%" width="120%" height="125%">
              <feDropShadow
                dx="0"
                dy="4"
                stdDeviation="5"
                floodColor="#145C46"
                floodOpacity="0.16"
              />
            </filter>
            <pattern
              id="sidoarjoGrid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="#3D7A63"
                strokeWidth="0.5"
                strokeOpacity="0.16"
              />
            </pattern>
          </defs>

          {/* Latar belakang grid peta + perairan Selat Madura */}
          <rect width="460" height="276" fill="url(#sidoarjoGrid)" />
          <path
            d="M 355 0 L 460 0 L 460 276 L 375 276 Q 345 140 355 0 Z"
            fill="url(#maduraStrait)"
          />
          <text
            x="414"
            y="88"
            textAnchor="middle"
            fontSize="9"
            fontStyle="italic"
            fontWeight="600"
            fill="#145C46"
            fillOpacity="0.52"
          >
            Selat Madura
          </text>

          {/* Siluet asli batas administrasi Kabupaten Sidoarjo */}
          <path
            d={sidoarjoPath}
            fill="url(#sidoarjoLand)"
            stroke="#145C46"
            strokeWidth="2"
            strokeLinejoin="round"
            filter="url(#sidoarjoShadow)"
          />

          {/* Tekstur garis dalam wilayah */}
          <path
            d={sidoarjoPath}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeOpacity="0.85"
          />

          {/* 18 titik kecamatan Kabupaten Sidoarjo */}
          {SIDOARJO_DISTRICTS.map((dist) => {
            const { x, y } = projectSidoarjoLatLng(
              dist.centerLat,
              dist.centerLng,
              460,
              276,
              18
            );
            const labelOffset = LABELED_DISTRICTS[dist.name];
            return (
              <g key={dist.code}>
                <circle
                  cx={x}
                  cy={y}
                  r={labelOffset ? 2.6 : 1.9}
                  fill="#3D7A63"
                  fillOpacity={labelOffset ? 0.72 : 0.45}
                />
                {labelOffset && (
                  <text
                    x={x + labelOffset.dx}
                    y={y + labelOffset.dy}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="600"
                    fill="#1F332C"
                    fillOpacity="0.88"
                  >
                    {dist.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* Pin titik usaha NU di koordinat aslinya */}
          {businesses.map((biz) => {
            const { x, y } = projectSidoarjoLatLng(
              biz.latitude,
              biz.longitude,
              460,
              276,
              18
            );
            const isActive = activeBusiness?.id === biz.id;
            const safeColor = /^#[0-9A-Fa-f]{6}$/.test(biz.category.marker_color)
              ? biz.category.marker_color
              : "#145C46";

            return (
              <g
                key={biz.id}
                role="button"
                tabIndex={0}
                aria-label={`${biz.name} di Kecamatan ${biz.district.name}`}
                onClick={() => setActiveId(biz.id)}
                onMouseEnter={() => setActiveId(biz.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(biz.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {isActive && (
                  <>
                    <circle
                      cx={x}
                      cy={y}
                      r="14"
                      fill="none"
                      stroke="#B58938"
                      strokeWidth="1.5"
                      strokeOpacity="0.55"
                      className="animate-ping"
                      style={{ transformOrigin: `${x}px ${y}px` }}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="10"
                      fill="#B58938"
                      fillOpacity="0.2"
                    />
                  </>
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isActive ? 6.2 : 4.5}
                  fill={safeColor}
                  stroke="#FFFFFF"
                  strokeWidth={isActive ? 2 : 1.5}
                />
              </g>
            );
          })}
        </svg>

        {/* Overlay bar untuk info pin aktif & tombol Buka Peta */}
        <div
          className={`border-t px-2.5 py-2 backdrop-blur-md sm:px-3 sm:py-2.5 ${
            darkSurface
              ? "border-[#c4d5cc] bg-[#f3f7f4]/96"
              : "border-emerald-950/[0.08] bg-white/92"
          }`}
        >
          <div className="flex min-w-0 items-center justify-between gap-2">
            {activeBusiness ? (
              <Link
                href={`/usaha/${activeBusiness.id}`}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg transition-colors hover:text-[var(--color-primary)]"
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                  style={{
                    backgroundColor: activeBusiness.category.marker_color,
                  }}
                >
                  <CategoryIcon
                    name={activeBusiness.category.icon_name}
                    className="h-3.5 w-3.5"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                    {activeBusiness.name}
                  </p>
                  <p className="truncate text-xs text-[var(--color-ink-muted)]">
                    Kec. {activeBusiness.district.name} &middot;{" "}
                    {activeBusiness.category.name}
                  </p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
              </Link>
            ) : (
              <p className="text-xs font-semibold text-[var(--color-ink)]">
                {totalDistricts} Kecamatan Siap Dipetakan
              </p>
            )}

            <Link
              href="/peta"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buka Peta</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Tombol cepat filter kecamatan */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0">
        {QUICK_CHIPS.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            className={
              darkSurface
                ? "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50 backdrop-blur-sm transition-colors hover:bg-white/20 sm:justify-start"
                : "glass-panel inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-white sm:justify-start"
            }
          >
            <MapPin
              className={`h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5 ${
                darkSurface
                  ? chip.primary
                    ? "text-[#ebc87a]"
                    : "text-emerald-200"
                  : chip.primary
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--color-secondary)]"
              }`}
              aria-hidden="true"
            />
            <span>{chip.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
