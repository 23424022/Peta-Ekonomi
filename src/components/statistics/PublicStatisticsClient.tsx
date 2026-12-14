"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Network,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { formatIndonesianDate } from "@/lib/utils";

interface DistrictPotentialItem {
  id: string;
  code: string;
  name: string;
  approved: number;
  total_villages: number;
  covered_villages: number;
  coverage_pct: number;
  top_category: string | null;
  completeness_label: string;
}

interface StatBucket {
  key?: string;
  id?: string;
  name?: string;
  label?: string;
  marker_color?: string;
  count: number;
}

interface PublicStatsResponse {
  updated_at: string;
  is_prototype_mode: boolean;
  extended_schema_ready: boolean;
  summary: {
    official_verified_count: number;
    total_registered_count: number;
    simulation_count: number;
    covered_districts_count: number;
    total_districts: number;
    covered_villages_count: number;
    total_villages: number;
  };
  by_district: DistrictPotentialItem[];
  by_category: StatBucket[];
  by_scale: StatBucket[];
  by_affiliation: StatBucket[];
  by_legal_status: StatBucket[];
  by_employee_range: StatBucket[];
  by_partnership_need: StatBucket[];
  indicator_definitions: Array<{
    key: string;
    label: string;
    definition: string;
  }>;
}

function HorizontalBreakdown({
  title,
  items,
  emptyNote,
}: {
  title: string;
  items: StatBucket[];
  emptyNote?: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.count));
  const totalSum = items.reduce((acc, i) => acc + i.count, 0);

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
        {title}
      </h2>
      {totalSum === 0 && emptyNote ? (
        <p className="rounded-xl bg-white/70 p-3 text-xs text-[var(--color-ink-muted)]">
          {emptyNote}
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const label = item.label ?? item.name ?? item.key ?? "-";
            const pct = Math.round((item.count / maxVal) * 100);
            return (
              <div key={item.id ?? item.key ?? label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 truncate font-medium text-[var(--color-ink)]">
                    {item.marker_color && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.marker_color }}
                      />
                    )}
                    <span className="truncate">{label}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums text-[var(--color-primary)]">
                    {item.count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.count > 0 ? Math.max(pct, 6) : 0}%`,
                      backgroundColor: item.marker_color ?? "#1f6e55",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function PublicStatisticsClient() {
  const [data, setData] = React.useState<PublicStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = React.useState<"ALL" | "ACTIVE" | "LOW_COVERAGE">("ALL");

  const loadStats = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/statistics/public", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(
          json?.error?.message ?? "Gagal memuat statistik perekonomian."
        );
        return;
      }
      setData(json.data);
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server statistik.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const filteredDistricts = React.useMemo(() => {
    if (!data) return [];
    if (districtFilter === "ACTIVE") {
      return data.by_district.filter((d) => d.approved > 0);
    }
    if (districtFilter === "LOW_COVERAGE") {
      return data.by_district.filter((d) => d.coverage_pct < 20);
    }
    return data.by_district;
  }, [data, districtFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <ErrorState
        description={errorMsg ?? "Data statistik belum tersedia."}
        onRetry={loadStats}
      />
    );
  }

  const showSimulationBanner =
    data.is_prototype_mode || data.summary.simulation_count > 0;

  return (
    <div className="space-y-6">
      {showSimulationBanner && (
        <SimulationDataBanner
          simulationCount={
            data.summary.simulation_count > 0
              ? data.summary.simulation_count
              : undefined
          }
        />
      )}

      <section className="glass-surface rounded-3xl p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Badge tone="emerald">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Dashboard Statistik &amp; Peta Potensi Ekonomi
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl">
              Statistik Perekonomian Warga NU Sidoarjo
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Pemetaan persebaran usaha terverifikasi, klasifikasi skala (PP 7/2021),
              afiliasi kelembagaan, legalitas, dan tingkat kelengkapan pendataan
              di 18 kecamatan Kabupaten Sidoarjo.
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <p className="text-[11px] font-medium text-[var(--color-ink-muted)]">
              Pembaruan data terakhir:
            </p>
            <p className="text-xs font-bold text-[var(--color-primary)]">
              {formatIndonesianDate(data.updated_at)}
            </p>
          </div>
        </div>
      </section>

      {/* Kartu Ringkasan Resmi */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
            <span>Usaha Terverifikasi Resmi</span>
            <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[var(--color-primary)]">
            {data.summary.official_verified_count}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
            Dari {data.summary.total_registered_count} entri riil terdaftar
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
            <span>Kecamatan Terjangkau</span>
            <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[var(--color-ink)]">
            {data.summary.covered_districts_count} / {data.summary.total_districts}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
            Kecamatan di Kab. Sidoarjo
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
            <span>Kelengkapan Desa Terdata</span>
            <Building2 className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[var(--color-ink)]">
            {data.summary.covered_villages_count} / {data.summary.total_villages}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
            Desa &amp; kelurahan terisi
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
            <span>Data Simulasi Dipisahkan</span>
            <Store className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-amber-700">
            {data.summary.simulation_count}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
            Tidak dicampur ke metrik resmi
          </p>
        </Card>
      </section>

      {/* Peta Potensi & Kelengkapan Pendataan 18 Kecamatan */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-lg">
              Peta Potensi &amp; Kelengkapan Pendataan 18 Kecamatan
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Wilayah dengan entri masih sedikit menunjukkan prioritas perluasan pendataan MWC/Ranting, bukan berarti kurang berkembang.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "Semua (18)" },
                { id: "ACTIVE", label: "Sudah Terdata" },
                { id: "LOW_COVERAGE", label: "Prioritas Pendataan (<20%)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDistrictFilter(tab.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  districtFilter === tab.id
                    ? "bg-[var(--color-primary)] text-white"
                    : "border border-slate-200 bg-white/80 text-[var(--color-ink-muted)] hover:bg-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDistricts.map((dist) => {
            const tierTone =
              dist.approved === 0
                ? "neutral"
                : dist.coverage_pct >= 25
                ? "approved"
                : "emerald";
            return (
              <Link
                key={dist.id}
                href={`/peta?kecamatan=${encodeURIComponent(dist.name)}`}
                className="group block rounded-2xl border border-emerald-950/10 bg-white/80 p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[var(--color-ink)] group-hover:text-[var(--color-primary)]">
                      Kec. {dist.name}
                    </p>
                    <p className="text-[11px] text-[var(--color-ink-muted)]">
                      {dist.covered_villages}/{dist.total_villages} desa terdata (
                      {dist.coverage_pct}%)
                    </p>
                  </div>
                  <Badge tone={tierTone}>{dist.approved} usaha</Badge>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/75">
                  <div
                    className="h-full rounded-full bg-[var(--color-primary)]"
                    style={{
                      width: `${dist.coverage_pct > 0 ? Math.max(dist.coverage_pct, 8) : 0}%`,
                    }}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--color-ink-muted)]">
                  <span>{dist.completeness_label}</span>
                  {dist.top_category && (
                    <span className="font-semibold text-[var(--color-primary)]">
                      Dominan: {dist.top_category}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      {/* Grafik Batang Klasifikasi Ekonomi */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HorizontalBreakdown
          title="Sebaran per Kategori Usaha"
          items={data.by_category}
          emptyNote="Belum ada usaha terverifikasi resmi pada kategori ini."
        />
        <HorizontalBreakdown
          title="Klasifikasi Skala Usaha (PP No. 7 Tahun 2021)"
          items={data.by_scale}
          emptyNote="Belum ada usaha yang mengisi atribut skala usaha. Pemilik dapat melengkapinya lewat Edit Profil Usaha."
        />
        <HorizontalBreakdown
          title="Sebaran Afiliasi Kelembagaan NU"
          items={data.by_affiliation}
          emptyNote="Data afiliasi kelembagaan akan terisi setelah pendataan usaha diperbarui."
        />
        <HorizontalBreakdown
          title="Status Pemenuhan Legalitas & Kebutuhan Kemitraan"
          items={[...data.by_legal_status, ...data.by_partnership_need].slice(0, 10)}
          emptyNote="Belum ada data status legalitas atau kebutuhan kemitraan yang terpublikasikan."
        />
      </div>

      {/* Rentang Tenaga Kerja */}
      <HorizontalBreakdown
        title="Sebaran Rentang Tenaga Kerja (Hanya Usaha yang Menyetujui Publikasi)"
        items={data.by_employee_range}
        emptyNote="Belum ada usaha terverifikasi yang menayangkan rentang jumlah tenaga kerja secara publik."
      />

      {/* Definisi Indikator & Aksi Lanjut */}
      <Card className="p-4 sm:p-6">
        <div className="mb-3 flex items-center gap-2">
          <Info className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[var(--color-ink)] sm:text-base">
            Definisi Indikator &amp; Metodologi Statistik
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.indicator_definitions.map((def) => (
            <div
              key={def.key}
              className="rounded-xl border border-slate-200/75 bg-white/75 p-3 text-xs"
            >
              <p className="inline-flex items-center gap-1.5 font-bold text-[var(--color-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {def.label}
              </p>
              <p className="mt-1 leading-relaxed text-[var(--color-ink-muted)]">
                {def.definition}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/peta"
            className="glass-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Buka Peta Interaktif
          </Link>
          <Link
            href="/jaringan"
            className="glass-btn-clear inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--color-primary)]"
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            Lihat Jaringan &amp; Peluang Kemitraan NU
          </Link>
        </div>
      </Card>
    </div>
  );
}
