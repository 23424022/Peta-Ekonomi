"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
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

function formatDisplayBusinessName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed === trimmed.toLowerCase()) {
    return trimmed.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
  }
  return trimmed;
}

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
      className="w-full min-w-0 max-w-full"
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
        <div className="h-[150px] w-full md:h-[215px]">
          <svg
            viewBox="0 0 460 276"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Peta Wilayah Kabupaten Sidoarjo dan Titik Usaha NU"
            className="block h-full w-full select-none"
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
                    fillOpacity="0.92"
                    stroke="#FFFFFF"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                    style={{ paintOrder: "stroke" }}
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
        </div>

        {/* Overlay bar ringkas untuk info pin aktif & tombol Buka Peta */}
        <div
          className={`border-t px-2 py-1.5 backdrop-blur-md md:px-3 md:py-2 ${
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
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white shadow-xs md:h-7 md:w-7 md:rounded-lg"
                  style={{
                    backgroundColor: activeBusiness.category.marker_color,
                  }}
                >
                  <CategoryIcon
                    name={activeBusiness.category.icon_name}
                    className="h-3 w-3 md:h-3.5 md:w-3.5"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-semibold text-[var(--color-ink)] md:text-xs">
                    {formatDisplayBusinessName(activeBusiness.name)}
                  </p>
                  <p className="hidden truncate text-[11px] text-[var(--color-ink-muted)] md:block">
                    Kec. {activeBusiness.district.name} &middot;{" "}
                    {activeBusiness.category.name}
                  </p>
                </div>
                <ArrowUpRight className="hidden h-3.5 w-3.5 shrink-0 text-[var(--color-primary)] md:block" />
              </Link>
            ) : (
              <p className="text-xs font-semibold text-[var(--color-ink)]">
                {totalDistricts} Kecamatan Siap Dipetakan
              </p>
            )}

            <Link
              href="/peta"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-primary)] px-2.5 py-1 text-[10px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-primary-hover)] md:px-3 md:py-1.5 md:text-xs"
            >
              <Compass className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
              <span>Buka Peta</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
