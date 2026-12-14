"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  History,
  MapPin,
  Pencil,
  PlusCircle,
  Power,
  PowerOff,
  Store,
  Trash2,
  X,
} from "lucide-react";
import {
  BusinessScaleBadge,
  BusinessStatusBadge,
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatIndonesianDate } from "@/lib/utils";
import type {
  BusinessScale,
  BusinessStatus,
  InstitutionalAffiliation,
  NuAffiliation,
} from "@/types/database";

interface OwnerBusinessItem {
  id: string;
  name: string;
  owner_name: string;
  address_street: string;
  whatsapp_number: string;
  nu_affiliation: NuAffiliation;
  business_scale?: BusinessScale | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  last_data_confirmed_at?: string | null;
  status: BusinessStatus;
  revision_note: string | null;
  rejected_reason: string | null;
  submitted_at: string;
  verified_at: string | null;
  has_nib_doc: boolean;
  category: { id: string; name: string };
  district: { id: string; name: string };
  village: { id: string; name: string; type: string };
  photos: Array<{ id: string; public_url: string; sort_order: number }>;
}

interface VerificationHistoryLog {
  id: string;
  old_status: BusinessStatus | null;
  new_status: BusinessStatus;
  note: string | null;
  created_at: string;
  actor: { id: string; full_name: string; role: string } | null;
}

const STATUS_FILTERS: Array<{ value: "ALL" | BusinessStatus; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "PENDING", label: "Menunggu" },
  { value: "REVISION", label: "Perlu Revisi" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "INACTIVE", label: "Nonaktif" },
];

export default function OwnerBusinessesPage() {
  const { showToast } = useToast();
  const [items, setItems] = React.useState<OwnerBusinessItem[]>([]);
  const [filter, setFilter] = React.useState<"ALL" | BusinessStatus>("ALL");
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<{
    type: "deactivate" | "reactivate" | "delete";
    business: OwnerBusinessItem;
  } | null>(null);
  const [actionLoading, setActionLoading] = React.useState(false);
  const [confirmingAccurateId, setConfirmingAccurateId] = React.useState<
    string | null
  >(null);

  const [historyModal, setHistoryModal] = React.useState<{
    businessName: string;
    logs: VerificationHistoryLog[];
    loading: boolean;
  } | null>(null);

  const loadBusinesses = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/owner/businesses");
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ?? "Gagal memuat daftar usaha Anda."
        );
        return;
      }
      setItems(json.data ?? []);
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  const filteredItems = React.useMemo(() => {
    if (filter === "ALL") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  async function handleConfirmAccurate(biz: OwnerBusinessItem) {
    setConfirmingAccurateId(biz.id);
    try {
      const res = await fetch(`/api/businesses/${biz.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm_data_accurate: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal mengonfirmasi data",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }
      showToast({
        title: "Keakuratan data dikonfirmasi",
        description: `Data usaha "${biz.name}" ditandai masih aktif & akurat.`,
        variant: "success",
      });
      await loadBusinesses();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setConfirmingAccurateId(null);
    }
  }

  async function handleOpenHistory(biz: OwnerBusinessItem) {
    setHistoryModal({ businessName: biz.name, logs: [], loading: true });
    try {
      const res = await fetch(`/api/businesses/${biz.id}/history`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal memuat riwayat",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        setHistoryModal(null);
        return;
      }
      setHistoryModal({
        businessName: biz.name,
        logs: json.data?.logs ?? [],
        loading: false,
      });
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
      setHistoryModal(null);
    }
  }

  async function handleConfirmedAction() {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, business } = confirmAction;
      const res =
        type === "delete"
          ? await fetch(`/api/businesses/${business.id}`, { method: "DELETE" })
          : await fetch(`/api/businesses/${business.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                type === "reactivate" ? { reactivate: true } : { deactivate: true }
              ),
            });

      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal memproses tindakan",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }

      if (type === "delete") {
        showToast({
          title: "Usaha berhasil dihapus",
          description: `"${business.name}" telah dihapus permanen.`,
          variant: "success",
        });
      } else if (type === "reactivate") {
        const nextStatus = json?.data?.status;
        showToast({
          title:
            nextStatus === "APPROVED"
              ? "Usaha diaktifkan kembali"
              : "Aktivasi ulang diajukan",
          description:
            nextStatus === "APPROVED"
              ? `"${business.name}" kembali tayang di peta publik Sidoarjo.`
              : `"${business.name}" menunggu persetujuan ulang Admin PCNU.`,
          variant: "success",
        });
      } else {
        showToast({
          title: "Usaha berhasil dinonaktifkan",
          description: `"${business.name}" disembunyikan dari peta publik.`,
          variant: "success",
        });
      }
      setConfirmAction(null);
      await loadBusinesses();
    } catch {
      showToast({
        title: "Terjadi gangguan jaringan",
        variant: "error",
      });
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="glass-surface flex flex-col justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  filter === opt.value
                    ? "bg-[var(--color-primary)] text-white shadow-sm"
                    : "bg-white/60 text-[var(--color-ink-muted)] hover:bg-white hover:text-[var(--color-ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link href="/dashboard/usaha/baru">
            <Button size="sm" className="w-full sm:w-auto">
              <PlusCircle className="h-4 w-4" />
              Tambah Usaha Baru
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadBusinesses} />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title="Tidak ada usaha pada filter ini"
            description="Tambahkan usaha baru atau ubah filter status verifikasi."
            action={
              <Link href="/dashboard/usaha/baru">
                <Button size="sm">
                  <PlusCircle className="h-4 w-4" />
                  Daftarkan Usaha
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredItems.map((biz) => {
              const thumb = biz.photos?.[0]?.public_url ?? null;
              const villageLabel =
                biz.village?.type === "KELURAHAN"
                  ? `Kel. ${biz.village.name}`
                  : `Desa ${biz.village?.name ?? ""}`;

              return (
                <Card key={biz.id} className="p-3.5 sm:p-5">
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
                    <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-[var(--color-soft-tint)] sm:h-28 sm:w-36">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={biz.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                          <Store className="h-8 w-8" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <BusinessStatusBadge status={biz.status} />
                        <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                        {biz.business_scale && (
                          <BusinessScaleBadge scale={biz.business_scale} />
                        )}
                        {biz.institutional_affiliation && (
                          <InstitutionalAffiliationBadge
                            affiliation={biz.institutional_affiliation}
                          />
                        )}
                        <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-ink-muted)] sm:text-xs">
                          {biz.category?.name}
                        </span>
                        {biz.has_nib_doc && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            NIB Privat Tersimpan
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                          {biz.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span className="truncate">
                            {biz.address_street}, {villageLabel}, Kec.{" "}
                            {biz.district?.name}
                          </span>
                        </p>
                      </div>

                      {biz.status === "REVISION" && biz.revision_note && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-2.5 text-xs text-rose-900">
                          <p className="flex items-center gap-1.5 font-semibold">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                            Catatan Perbaikan dari Admin:
                          </p>
                          <p className="mt-1">{biz.revision_note}</p>
                        </div>
                      )}

                      {biz.status === "REJECTED" && biz.rejected_reason && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-2.5 text-xs text-rose-900">
                          <p className="font-semibold">Alasan Penolakan:</p>
                          <p className="mt-1">{biz.rejected_reason}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          Diajukan: {formatIndonesianDate(biz.submitted_at)}
                          {biz.verified_at
                            ? ` · Disetujui: ${formatIndonesianDate(biz.verified_at)}`
                            : ""}
                          {biz.last_data_confirmed_at
                            ? ` · Dikonfirmasi: ${formatIndonesianDate(
                                biz.last_data_confirmed_at
                              )}`
                            : ""}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenHistory(biz)}
                          >
                            <History className="h-3.5 w-3.5" />
                            Riwayat
                          </Button>
                          {biz.status === "APPROVED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              isLoading={confirmingAccurateId === biz.id}
                              onClick={() => handleConfirmAccurate(biz)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                              Konfirmasi Data Akurat
                            </Button>
                          )}
                          {biz.status === "APPROVED" && (
                            <Link href={`/usaha/${biz.id}`} target="_blank">
                              <Button variant="outline" size="sm">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Lihat Publik
                              </Button>
                            </Link>
                          )}
                          <Link href={`/dashboard/usaha/${biz.id}/edit`}>
                            <Button variant="secondary" size="sm">
                              <Pencil className="h-3.5 w-3.5" />
                              {biz.status === "REVISION"
                                ? "Perbaiki & Ajukan"
                                : "Edit"}
                            </Button>
                          </Link>
                          {biz.status === "APPROVED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  type: "deactivate",
                                  business: biz,
                                })
                              }
                            >
                              <PowerOff className="h-3.5 w-3.5" />
                              Nonaktifkan
                            </Button>
                          )}
                          {biz.status === "INACTIVE" && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  type: "reactivate",
                                  business: biz,
                                })
                              }
                            >
                              <Power className="h-3.5 w-3.5" />
                              Aktifkan Lagi
                            </Button>
                          )}
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({
                                type: "delete",
                                business: biz,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Riwayat Verifikasi & Perubahan */}
      {historyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <div className="glass-panel max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">
                  Riwayat Verifikasi &amp; Perubahan Status
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {historyModal.businessName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                aria-label="Tutup riwayat"
                className="cursor-pointer rounded-lg p-1 hover:bg-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {historyModal.loading ? (
                <Skeleton className="h-24 rounded-xl" />
              ) : historyModal.logs.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Belum ada catatan riwayat verifikasi untuk usaha ini.
                </p>
              ) : (
                historyModal.logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-200/80 bg-white/80 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <BusinessStatusBadge status={log.new_status} />
                      <span className="text-[11px] text-[var(--color-ink-muted)]">
                        {formatIndonesianDate(log.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[var(--color-ink)]">
                      {log.note ?? "Perubahan status tercatat oleh sistem."}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                      Petugas: {log.actor?.full_name ?? "Sistem"}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete"
            ? "Hapus Usaha Permanen?"
            : confirmAction?.type === "reactivate"
            ? "Aktifkan Kembali Penayangan Usaha?"
            : "Nonaktifkan Penayangan Usaha?"
        }
        description={
          confirmAction?.type === "delete"
            ? `Usaha "${confirmAction?.business.name}" beserta seluruh foto dan dokumen privatnya akan dihapus permanen.`
            : confirmAction?.type === "reactivate"
            ? `Usaha "${confirmAction?.business.name}" akan diaktifkan kembali agar dapat tampil di peta publik Sidoarjo.`
            : `Usaha "${confirmAction?.business.name}" akan disembunyikan sementara dari peta publik Sidoarjo.`
        }
        confirmLabel={
          confirmAction?.type === "delete"
            ? "Ya, Hapus Usaha"
            : confirmAction?.type === "reactivate"
            ? "Ya, Aktifkan Lagi"
            : "Ya, Nonaktifkan"
        }
        tone={confirmAction?.type === "delete" ? "danger" : "primary"}
        isLoading={actionLoading}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </>
  );
}
