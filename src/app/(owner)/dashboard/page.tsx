"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Store,
} from "lucide-react";
import { BusinessStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { formatIndonesianDate } from "@/lib/utils";
import type { BusinessStatus } from "@/types/database";

interface OwnerBusinessSummary {
  id: string;
  name: string;
  status: BusinessStatus;
  revision_note: string | null;
  rejected_reason: string | null;
  submitted_at: string;
  category: { id: string; name: string };
  district: { id: string; name: string };
  village: { id: string; name: string; type: string };
  photos: Array<{ public_url: string; sort_order: number }>;
}

export default function OwnerDashboardPage() {
  const [businesses, setBusinesses] = React.useState<OwnerBusinessSummary[]>([]);
  const [unreadMessages, setUnreadMessages] = React.useState(0);
  const [unreadNotifications, setUnreadNotifications] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [bizRes, convRes, notifRes] = await Promise.all([
        fetch("/api/owner/businesses"),
        fetch("/api/chat/conversations"),
        fetch("/api/notifications?limit=10"),
      ]);

      const bizJson = await bizRes.json();
      if (!bizRes.ok || !bizJson.success) {
        setErrorMessage(
          bizJson?.error?.message ?? "Gagal memuat ringkasan usaha."
        );
        return;
      }

      setBusinesses(bizJson.data ?? []);

      if (convRes.ok) {
        const convJson = await convRes.json();
        if (convJson.success) {
          setUnreadMessages(convJson.data?.total_unread ?? 0);
        }
      }
      if (notifRes.ok) {
        const notifJson = await notifRes.json();
        if (notifJson.success) {
          setUnreadNotifications(notifJson.data?.unread_count ?? 0);
        }
      }
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = React.useMemo(() => {
    return {
      total: businesses.length,
      approved: businesses.filter((b) => b.status === "APPROVED").length,
      pending: businesses.filter((b) => b.status === "PENDING").length,
      revision: businesses.filter((b) => b.status === "REVISION").length,
    };
  }, [businesses]);

  return (
    <div className="space-y-4 sm:space-y-6">
        <div className="glass-surface flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] sm:text-[11px]">
              Portal Mitra Ekonomi NU
            </p>
            <h2 className="mt-1 text-base font-extrabold leading-snug tracking-tight text-[var(--color-ink)] sm:text-xl">
              Kelola Usaha &amp; Komunikasi Pelanggan
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Pantau status verifikasi Admin LPNU dan balas pesan pengunjung secara langsung.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/pesan">
              <Button variant="outline" size="sm">
                <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Pesan ({unreadMessages})
              </Button>
            </Link>
            <Link href="/dashboard/usaha/baru">
              <Button size="sm">
                <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Daftarkan Usaha
              </Button>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadData} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                    Total Usaha
                  </span>
                  <Store className="h-4 w-4 text-[var(--color-primary)]" />
                </div>
                <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-[var(--color-ink)] sm:text-2xl">
                  {counts.total}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                  Maksimal 10 usaha/akun
                </p>
              </Card>

              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                    Tayang di Peta
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-emerald-700 sm:text-2xl">
                  {counts.approved}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                  Terverifikasi LPNU
                </p>
              </Card>

              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                    Menunggu Review
                  </span>
                  <Clock3 className="h-4 w-4 text-amber-600" />
                </div>
                <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-amber-700 sm:text-2xl">
                  {counts.pending}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                  Dalam antrean admin
                </p>
              </Card>

              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                    Perlu Perbaikan
                  </span>
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                </div>
                <p className="mt-1.5 text-xl font-extrabold tabular-nums tracking-tight text-orange-700 sm:text-2xl">
                  {counts.revision}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                  {unreadNotifications} notifikasi belum dibaca
                </p>
              </Card>
            </div>

            {counts.revision > 0 && (
              <div className="rounded-2xl border border-orange-300/80 bg-orange-50/90 p-3.5 text-xs text-orange-900 sm:p-4 sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" />
                  <div>
                    <p className="font-semibold">
                      Ada {counts.revision} pengajuan usaha yang membutuhkan revisi.
                    </p>
                    <p className="mt-0.5 text-orange-800/90">
                      Silakan buka menu Daftar Usaha Saya untuk membaca catatan admin dan mengirim ulang perbaikan.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5 sm:space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                  Usaha Terbaru Anda
                </h3>
                <Link
                  href="/dashboard/usaha"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline sm:text-sm"
                >
                  Lihat Semua
                </Link>
              </div>

              {businesses.length === 0 ? (
                <EmptyState
                  title="Belum ada usaha terdaftar"
                  description="Daftarkan usaha warga NU atau mitra di Kabupaten Sidoarjo agar dapat tampil di peta publik."
                  action={
                    <Link href="/dashboard/usaha/baru">
                      <Button size="sm">
                        <PlusCircle className="h-4 w-4" />
                        Tambah Usaha Pertama
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {businesses.slice(0, 4).map((biz) => {
                    const thumb = biz.photos?.[0]?.public_url ?? null;
                    return (
                      <Card key={biz.id} className="flex items-center gap-3 p-3 sm:p-4">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--color-soft-tint)] sm:h-16 sm:w-16">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={biz.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                              <Store className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <BusinessStatusBadge status={biz.status} />
                            <span className="text-[11px] text-[var(--color-ink-muted)] sm:text-xs">
                              {biz.category?.name}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-[13px] font-bold text-[var(--color-ink)] sm:text-sm">
                            {biz.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--color-ink-muted)] sm:text-xs">
                            Kec. {biz.district?.name} · Diajukan{" "}
                            {formatIndonesianDate(biz.submitted_at)}
                          </p>
                        </div>
                        <Link href={`/dashboard/usaha/${biz.id}/edit`}>
                          <Button variant="outline" size="sm">
                            Kelola
                          </Button>
                        </Link>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
  );
}
