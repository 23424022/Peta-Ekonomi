"use client";

import * as React from "react";
import { Activity, ShieldCheck } from "lucide-react";
import { BusinessStatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { formatIndonesianDate } from "@/lib/utils";
import type { BusinessStatus } from "@/types/database";

interface VerificationLogItem {
  id: string;
  previous_status: BusinessStatus | null;
  new_status: BusinessStatus;
  note: string | null;
  created_at: string;
  business: { id: string; name: string } | null;
  admin: { id: string; full_name: string; email: string } | null;
}

interface ActivityLogItem {
  id: string;
  action: string;
  entity_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor: { id: string; full_name: string; email: string } | null;
}

export default function AdminActivityLogsPage() {
  const [tab, setTab] = React.useState<"verifikasi" | "aktivitas">("verifikasi");
  const [verifLogs, setVerifLogs] = React.useState<VerificationLogItem[]>([]);
  const [actLogs, setActLogs] = React.useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/activity-logs?tab=${tab}&limit=40`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ?? "Gagal memuat riwayat aktivitas."
        );
        return;
      }

      if (tab === "verifikasi") {
        setVerifLogs(json.data?.items ?? []);
      } else {
        setActLogs(json.data?.items ?? []);
      }
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [tab]);

  React.useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-4">
        <div className="glass-surface flex flex-wrap items-center gap-2 rounded-2xl p-3 sm:p-4">
          <button
            type="button"
            onClick={() => setTab("verifikasi")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              tab === "verifikasi"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "bg-white/70 text-[var(--color-ink-muted)] hover:bg-white"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Riwayat Verifikasi Usaha
          </button>
          <button
            type="button"
            onClick={() => setTab("aktivitas")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              tab === "aktivitas"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "bg-white/70 text-[var(--color-ink-muted)] hover:bg-white"
            }`}
          >
            <Activity className="h-4 w-4" />
            Log Aktivitas Sistem
          </button>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadLogs} />
        ) : tab === "verifikasi" ? (
          verifLogs.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat verifikasi"
              description="Setiap keputusan verifikasi Admin LPNU akan tercatat otomatis di sini."
            />
          ) : (
            <div className="space-y-2.5">
              {verifLogs.map((log) => (
                <Card key={log.id} className="p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[var(--color-ink)]">
                        {log.business?.name ?? "Usaha"}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Diproses oleh: {log.admin?.full_name ?? "Sistem"} ·{" "}
                        {formatIndonesianDate(log.created_at)}
                      </p>
                    </div>
                    <BusinessStatusBadge status={log.new_status} />
                  </div>
                  {log.note && (
                    <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-xs text-[var(--color-ink)]">
                      Catatan: {log.note}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          )
        ) : actLogs.length === 0 ? (
          <EmptyState
            title="Belum ada log aktivitas sistem"
            description="Aktivitas seperti perubahan kategori, pengguna, dan ekspor data akan muncul di sini."
          />
        ) : (
          <div className="space-y-2.5">
            {actLogs.map((log) => (
              <Card key={log.id} className="p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[var(--color-primary)]">
                      {log.action} ({log.entity_type})
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      Pelaku: {log.actor?.full_name ?? "Sistem"} (
                      {log.actor?.email ?? "-"})
                    </p>
                  </div>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">
                    {formatIndonesianDate(log.created_at)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
  );
}
