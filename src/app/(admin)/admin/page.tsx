"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  Flag,
  MapPin,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { BusinessStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { formatIndonesianDate } from "@/lib/utils";
import type { BusinessStatus } from "@/types/database";

interface AdminStatsPayload {
  summary: {
    total_businesses: number;
    real_count?: number;
    simulation_count?: number;
    open_reports_count?: number;
    potential_duplicates_count?: number;
    updated_at?: string;
    status_counts: Record<BusinessStatus, number>;
    total_users: number;
    active_categories: number;
    total_districts: number;
  };
  by_district: Array<{
    id: string;
    code: string;
    name: string;
    total: number;
    approved: number;
    pending: number;
  }>;
  by_category: Array<{
    id: string;
    name: string;
    marker_color: string;
    total: number;
    approved: number;
  }>;
  by_scale?: Array<{ key: string; label: string; count: number }>;
  by_affiliation?: Array<{ key: string; label: string; count: number }>;
  recent_verifications: Array<{
    id: string;
    new_status: BusinessStatus;
    note: string | null;
    created_at: string;
    business: { id: string; name: string } | null;
    admin: { id: string; full_name: string } | null;
  }>;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<AdminStatsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/admin/stats");
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ??
            "Gagal memuat statistik Admin LPNU. Pastikan akun Anda berhak akses ADMIN."
        );
        return;
      }
      setStats(json.data);
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const maxDistrictCount = React.useMemo(() => {
    if (!stats) return 1;
    return Math.max(1, ...stats.by_district.map((d) => d.total));
  }, [stats]);

  return (
    <>
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : errorMessage || !stats ? (
        <ErrorState
          description={errorMessage ?? "Data statistik tidak tersedia."}
          onRetry={loadStats}
        />
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <div className="glass-surface flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] sm:text-[11px]">
                Panel Kendali PCNU &amp; LPNU Sidoarjo
              </p>
              <h2 className="mt-1 text-base font-extrabold leading-snug tracking-tight text-[var(--color-ink)] sm:text-xl">
                Ringkasan Ekosistem Usaha Nahdliyin
              </h2>
              {stats.summary.updated_at && (
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                  Pembaruan statistik:{" "}
                  {formatIndonesianDate(stats.summary.updated_at)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/verifikasi">
                <Button size="sm">
                  Antrean Verifikasi ({stats.summary.status_counts.PENDING})
                </Button>
              </Link>
              <Link href="/admin/export">
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Export Laporan
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-3">
            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Data Riil / Total
                </span>
                <Store className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-[var(--color-ink)] sm:text-2xl">
                {stats.summary.real_count ?? stats.summary.total_businesses}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                {stats.summary.status_counts.APPROVED} disetujui ·{" "}
                {stats.summary.simulation_count ?? 0} simulasi
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Perlu Verifikasi
                </span>
                <Clock3 className="h-4 w-4 text-[#1f6e55]" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-[#144334] sm:text-2xl">
                {stats.summary.status_counts.PENDING}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                +{stats.summary.status_counts.REVISION} menunggu revisi
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Laporan Warga
                </span>
                <Flag className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-amber-700 sm:text-2xl">
                {stats.summary.open_reports_count ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                <Link href="/admin/verifikasi" className="underline">
                  Tinjau laporan terbuka
                </Link>
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Potensi Duplikat
                </span>
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-rose-700 sm:text-2xl">
                {stats.summary.potential_duplicates_count ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                Entri mirip / &lt;100m
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Akun Terdaftar
                </span>
                <Users className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-[var(--color-ink)] sm:text-2xl">
                {stats.summary.total_users}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                Warga &amp; pemilik usaha
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Kategori Aktif
                </span>
                <Tags className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-emerald-700 sm:text-2xl">
                {stats.summary.active_categories}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                Di {stats.summary.total_districts} kecamatan Sidoarjo
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Sebaran 18 Kecamatan */}
            <Card className="p-4 sm:p-5 lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                  <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                  Sebaran Usaha di 18 Kecamatan Sidoarjo
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {stats.by_district.map((dist) => {
                  const pct = Math.round((dist.total / maxDistrictCount) * 100);
                  return (
                    <div
                      key={dist.id}
                      className="rounded-xl border border-slate-200/70 bg-white/60 p-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {dist.name}
                        </span>
                        <span className="text-[11px] text-[var(--color-ink-muted)]">
                          <strong className="text-[var(--color-primary)]">
                            {dist.approved}
                          </strong>{" "}
                          / {dist.total}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div
                          className="h-full rounded-full bg-[var(--color-primary)] transition-all"
                          style={{
                            width: `${Math.max(pct, dist.total > 0 ? 8 : 0)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Skala & Afiliasi LPNU */}
              {(stats.by_scale || stats.by_affiliation) && (
                <div className="mt-5 grid gap-4 border-t border-slate-200/70 pt-4 sm:grid-cols-2">
                  {stats.by_scale && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                        Klasifikasi Skala Usaha
                      </h4>
                      {stats.by_scale.map((s) => (
                        <div
                          key={s.key}
                          className="flex items-center justify-between rounded-lg bg-white/65 px-3 py-1.5 text-xs"
                        >
                          <span className="text-[var(--color-ink)]">
                            {s.label}
                          </span>
                          <span className="font-bold tabular-nums text-[var(--color-primary)]">
                            {s.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {stats.by_affiliation && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                        Afiliasi Kelembagaan NU
                      </h4>
                      {stats.by_affiliation.map((a) => (
                        <div
                          key={a.key}
                          className="flex items-center justify-between rounded-lg bg-white/65 px-3 py-1.5 text-xs"
                        >
                          <span className="text-[var(--color-ink)]">
                            {a.label}
                          </span>
                          <span className="font-bold tabular-nums text-[var(--color-primary)]">
                            {a.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Aktivitas Verifikasi Terakhir & Kategori */}
            <div className="space-y-4">
              <Card className="p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                  Ringkasan per Kategori
                </h3>
                <div className="space-y-2">
                  {stats.by_category.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.marker_color }}
                        />
                        <span className="font-medium text-[var(--color-ink)]">
                          {cat.name}
                        </span>
                      </div>
                      <span className="font-bold text-[var(--color-primary)]">
                        {cat.approved}/{cat.total}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" />
                    Verifikasi Terbaru
                  </h3>
                  <Link
                    href="/admin/aktivitas"
                    className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                  >
                    Semua
                  </Link>
                </div>
                {stats.recent_verifications.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Belum ada log verifikasi.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {stats.recent_verifications.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-slate-200/70 bg-white/60 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-[var(--color-ink)]">
                            {log.business?.name ?? "Usaha"}
                          </span>
                          <BusinessStatusBadge status={log.new_status} />
                        </div>
                        <p className="mt-1 text-[10px] text-[var(--color-ink-muted)]">
                          {log.admin?.full_name ?? "Admin"} ·{" "}
                          {formatIndonesianDate(log.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
