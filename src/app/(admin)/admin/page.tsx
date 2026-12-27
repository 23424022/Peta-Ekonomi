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
  RefreshCw,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { Badge, BusinessStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatIndonesianDate } from "@/lib/utils";
import type { BusinessStatus } from "@/types/database";

interface SitasnudaStatusPayload {
  enabled: boolean;
  mode: "mock" | "live" | "disabled";
  has_api_key: boolean;
  reason?: string;
  schema_ready: boolean;
  sitasnuda_count: number;
  needs_map_pin_count: number;
  last_synced_at: string | null;
}

interface SitasnudaSyncResultPayload {
  enabled: boolean;
  mode: "mock" | "live" | "disabled";
  synced_at: string;
  message: string;
  inserted: number;
  updated: number;
  skipped: number;
  needs_pin: number;
  total_fetched: number;
}

interface AdminStatsPayload {
  summary: {
    total_businesses: number;
    real_count?: number;
    simulation_count?: number;
    needs_map_pin_count?: number;
    sitasnuda_count?: number;
    last_sitasnuda_sync_at?: string | null;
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
  const { showToast } = useToast();
  const [stats, setStats] = React.useState<AdminStatsPayload | null>(null);
  const [syncStatus, setSyncStatus] =
    React.useState<SitasnudaStatusPayload | null>(null);
  const [syncResult, setSyncResult] =
    React.useState<SitasnudaSyncResultPayload | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadSyncStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/sync-sitasnuda");
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        setSyncStatus(json.data);
      }
    } catch {
      // Status integrasi bersifat opsional agar tidak memblokir dashboard
    }
  }, []);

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
    void loadSyncStatus();
  }, [loadStats, loadSyncStatus]);

  async function handleSyncSitasnuda() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/admin/sync-sitasnuda", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Sinkronisasi SITASNUDA gagal",
          description:
            json?.error?.message ?? "Periksa konfigurasi dan migrasi database.",
          variant: "error",
        });
        return;
      }
      const data = json.data as SitasnudaSyncResultPayload;
      setSyncResult(data);
      showToast({
        title: data.enabled
          ? "Sinkronisasi SITASNUDA selesai"
          : "Integrasi SITASNUDA nonaktif",
        description: data.message,
        variant: data.enabled ? "success" : "info",
      });
      await Promise.all([loadStats(), loadSyncStatus()]);
    } catch {
      showToast({
        title: "Gangguan jaringan",
        description: "Tidak dapat menghubungi endpoint sinkronisasi.",
        variant: "error",
      });
    } finally {
      setSyncing(false);
    }
  }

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
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] sm:text-xs">
                Panel Kendali PCNU &amp; LPNU Sidoarjo
              </p>
              <h2 className="mt-1 text-base font-extrabold leading-snug tracking-tight text-[var(--color-ink)] sm:text-xl">
                Ringkasan Ekosistem Usaha Nahdliyin
              </h2>
              {stats.summary.updated_at && (
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  Pembaruan statistik:{" "}
                  {formatIndonesianDate(stats.summary.updated_at)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                isLoading={syncing}
                onClick={handleSyncSitasnuda}
              >
                <RefreshCw className="h-4 w-4" />
                Sync Data SITASNUDA
              </Button>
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

          {/* Integrasi Eksternal Satu Arah: SITASNUDA (nusidoarjo.org) */}
          <Card className="p-3.5 sm:p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-[var(--color-ink)] sm:text-sm">
                    Integrasi SITASNUDA (nusidoarjo.org)
                  </span>
                  {syncStatus?.mode === "mock" ? (
                    <Badge tone="gold">Mode Mock</Badge>
                  ) : syncStatus?.mode === "live" ? (
                    <Badge tone="emerald">API Live</Badge>
                  ) : (
                    <Badge tone="neutral">Nonaktif</Badge>
                  )}
                  {(stats.summary.needs_map_pin_count ??
                    syncStatus?.needs_map_pin_count ??
                    0) > 0 && (
                    <Link href="/admin/usaha?needs_map_pin=true">
                      <Badge tone="revision" className="hover:opacity-90">
                        <MapPin className="h-3 w-3" />
                        Perlu Pin Peta (
                        {stats.summary.needs_map_pin_count ??
                          syncStatus?.needs_map_pin_count ??
                          0}
                        )
                      </Badge>
                    </Link>
                  )}
                </div>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {syncStatus && !syncStatus.schema_ready ? (
                    <>
                      Jalankan migrasi{" "}
                      <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                        008_sitasnuda_external_sync.sql
                      </code>{" "}
                      di Supabase SQL Editor untuk mengaktifkan penyimpanan hasil
                      sync.
                    </>
                  ) : syncStatus?.mode === "disabled" ? (
                    syncStatus.reason
                  ) : (
                    <>
                      {stats.summary.sitasnuda_count ??
                        syncStatus?.sitasnuda_count ??
                        0}{" "}
                      usaha tersinkron · Terakhir:{" "}
                      {stats.summary.last_sitasnuda_sync_at ??
                      syncStatus?.last_synced_at
                        ? formatIndonesianDate(
                            (stats.summary.last_sitasnuda_sync_at ??
                              syncStatus?.last_synced_at)!
                          )
                        : "Belum pernah disinkronkan"}
                    </>
                  )}
                </p>
              </div>
              <Link
                href="/admin/usaha?needs_map_pin=true"
                className="shrink-0 text-xs font-semibold text-[var(--color-primary)] hover:underline"
              >
                Filter Perlu Pin Peta &rarr;
              </Link>
            </div>

            {syncResult && (
              <div
                className={
                  syncResult.enabled
                    ? "mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3"
                    : "mt-3 rounded-xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs text-amber-900"
                }
              >
                <p className="text-xs font-semibold text-[var(--color-ink)]">
                  {syncResult.message}
                </p>
                {syncResult.enabled && (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-lg bg-white/85 px-2.5 py-1.5">
                      <span className="text-[var(--color-ink-muted)]">
                        Ditambahkan
                      </span>
                      <p className="font-mono text-sm font-bold text-emerald-700">
                        {syncResult.inserted}
                      </p>
                    </div>
                    <div className="rounded-lg bg-white/85 px-2.5 py-1.5">
                      <span className="text-[var(--color-ink-muted)]">
                        Diperbarui
                      </span>
                      <p className="font-mono text-sm font-bold text-[var(--color-primary)]">
                        {syncResult.updated}
                      </p>
                    </div>
                    <div className="rounded-lg bg-white/85 px-2.5 py-1.5">
                      <span className="text-[var(--color-ink-muted)]">
                        Dilewati
                      </span>
                      <p className="font-mono text-sm font-bold text-slate-700">
                        {syncResult.skipped}
                      </p>
                    </div>
                    <Link
                      href="/admin/usaha?needs_map_pin=true"
                      className="rounded-lg bg-amber-100/80 px-2.5 py-1.5 transition-colors hover:bg-amber-100"
                    >
                      <span className="text-amber-800">Perlu Pin Peta</span>
                      <p className="font-mono text-sm font-bold text-amber-900">
                        {syncResult.needs_pin}
                      </p>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-3">
            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Data Riil / Total
                </span>
                <Store className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-[var(--color-ink)] sm:text-2xl">
                {stats.summary.real_count ?? stats.summary.total_businesses}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                {stats.summary.status_counts.APPROVED} disetujui ·{" "}
                {stats.summary.simulation_count ?? 0} simulasi
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Perlu Verifikasi
                </span>
                <Clock3 className="h-4 w-4 text-[#1f6e55]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-emerald-700 sm:text-2xl">
                {stats.summary.status_counts.PENDING}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                +{stats.summary.status_counts.REVISION} menunggu revisi
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Laporan Warga
                </span>
                <Flag className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-amber-700 sm:text-2xl">
                {stats.summary.open_reports_count ?? 0}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                <Link href="/admin/verifikasi" className="underline">
                  Tinjau laporan terbuka
                </Link>
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Potensi Duplikat
                </span>
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-rose-700 sm:text-2xl">
                {stats.summary.potential_duplicates_count ?? 0}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                Entri mirip / &lt;100m
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Akun Terdaftar
                </span>
                <Users className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-[var(--color-ink)] sm:text-2xl">
                {stats.summary.total_users}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                Warga &amp; pemilik usaha
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                  Kategori Aktif
                </span>
                <Tags className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold tabular-nums tracking-tight text-emerald-700 sm:text-2xl">
                {stats.summary.active_categories}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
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
                        <span className="text-xs text-[var(--color-ink-muted)]">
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
                        <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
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
