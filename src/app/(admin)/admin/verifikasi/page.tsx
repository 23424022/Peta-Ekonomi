"use client";

import * as React from "react";
import {
  CheckCircle2,
  Eye,
  FileLock2,
  MapPin,
  Phone,
  PowerOff,
  RotateCcw,
  Store,
  X,
  XCircle,
} from "lucide-react";
import { BusinessStatusBadge, NuAffiliationBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatIndonesianDate } from "@/lib/utils";
import type { BusinessStatus, NuAffiliation } from "@/types/database";

interface AdminBusinessItem {
  id: string;
  name: string;
  owner_name: string;
  address_street: string;
  whatsapp_number: string;
  description: string;
  nu_affiliation: NuAffiliation;
  status: BusinessStatus;
  revision_note: string | null;
  rejected_reason: string | null;
  submitted_at: string;
  latitude: number;
  longitude: number;
  has_nib_doc: boolean;
  category: { id: string; name: string };
  district: { id: string; name: string };
  village: { id: string; name: string; type: string };
  owner: { id: string; full_name: string; email: string } | null;
  photos: Array<{ id: string; public_url: string; sort_order: number }>;
}

interface NibPreviewData {
  businessName: string;
  nib_number: string | null;
  signed_url: string | null;
  mime_type: string | null;
  expires_in_seconds: number;
}

export default function AdminVerificationQueuePage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = React.useState<BusinessStatus>(
    "PENDING"
  );
  const [items, setItems] = React.useState<AdminBusinessItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [nibPreview, setNibPreview] = React.useState<NibPreviewData | null>(
    null
  );
  const [nibLoadingId, setNibLoadingId] = React.useState<string | null>(null);

  const [decisionModal, setDecisionModal] = React.useState<{
    business: AdminBusinessItem;
    decision: "APPROVED" | "REVISION" | "REJECTED" | "INACTIVE";
  } | null>(null);
  const [noteInput, setNoteInput] = React.useState("");
  const [submittingDecision, setSubmittingDecision] = React.useState(false);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/admin/businesses?status=${encodeURIComponent(statusFilter)}&limit=50`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ?? "Gagal memuat antrean verifikasi."
        );
        return;
      }
      setItems(json.data ?? []);
    } catch {
      setErrorMessage("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  React.useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function handlePreviewNib(biz: AdminBusinessItem) {
    setNibLoadingId(biz.id);
    try {
      const res = await fetch(`/api/businesses/${biz.id}/nib-url`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal membuka dokumen NIB",
          description:
            json?.error?.message ?? "Dokumen NIB tidak tersedia atau gagal dibuat.",
          variant: "error",
        });
        return;
      }
      setNibPreview({
        businessName: biz.name,
        nib_number: json.data.nib_number ?? null,
        signed_url: json.data.signed_url ?? null,
        mime_type: json.data.mime_type ?? null,
        expires_in_seconds: json.data.expires_in_seconds ?? 300,
      });
    } catch {
      showToast({
        title: "Terjadi gangguan jaringan",
        variant: "error",
      });
    } finally {
      setNibLoadingId(null);
    }
  }

  async function handleConfirmDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!decisionModal) return;

    const { business, decision } = decisionModal;
    if (
      (decision === "REVISION" || decision === "REJECTED") &&
      noteInput.trim().length < 5
    ) {
      showToast({
        title: "Catatan wajib diisi (minimal 5 karakter)",
        description:
          "Berikan penjelasan yang jelas agar pemilik usaha dapat menindaklanjuti.",
        variant: "error",
      });
      return;
    }

    setSubmittingDecision(true);
    try {
      const res = await fetch(`/api/admin/businesses/${business.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          note: noteInput.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Keputusan gagal disimpan",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Keputusan verifikasi berhasil disimpan",
        description: `Status "${business.name}" telah diperbarui dan pemilik diberi notifikasi.`,
        variant: "success",
      });
      setDecisionModal(null);
      setNoteInput("");
      await loadQueue();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setSubmittingDecision(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "PENDING", label: "Menunggu Verifikasi" },
                { value: "REVISION", label: "Menunggu Revisi Pemilik" },
                { value: "REJECTED", label: "Ditolak" },
                { value: "INACTIVE", label: "Nonaktif" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === opt.value
                    ? "bg-[var(--color-primary)] text-white shadow-sm"
                    : "bg-white/70 text-[var(--color-ink-muted)] hover:bg-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={loadQueue}>
            Muat Ulang
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadQueue} />
        ) : items.length === 0 ? (
          <EmptyState
            title="Tidak ada antrean pada status ini"
            description="Semua pengajuan usaha pada kategori status ini telah diproses."
          />
        ) : (
          <div className="space-y-3">
            {items.map((biz) => {
              const villageLabel =
                biz.village?.type === "KELURAHAN"
                  ? `Kel. ${biz.village.name}`
                  : `Desa ${biz.village?.name ?? ""}`;

              return (
                <Card key={biz.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row">
                    {/* Foto Preview */}
                    <div className="grid grid-cols-3 gap-1.5 lg:w-56 lg:shrink-0 lg:grid-cols-1">
                      {(biz.photos?.length ?? 0) > 0 ? (
                        biz.photos.slice(0, 3).map((p, idx) => (
                          <div
                            key={p.id}
                            className={`overflow-hidden rounded-xl bg-slate-100 ${
                              idx === 0 ? "h-24 lg:h-32" : "h-24 lg:h-16"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.public_url}
                              alt={`${biz.name} foto ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))
                      ) : (
                        <div className="flex h-28 items-center justify-center rounded-xl bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
                          <Store className="h-8 w-8" />
                        </div>
                      )}
                    </div>

                    {/* Detail & Aksi */}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <BusinessStatusBadge status={biz.status} />
                          <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                          <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            {biz.category?.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--color-ink-muted)]">
                          Diajukan: {formatIndonesianDate(biz.submitted_at)}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                          {biz.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] sm:text-sm">
                          Pemilik: <strong>{biz.owner_name}</strong> · Akun:{" "}
                          {biz.owner?.email ?? "-"}
                        </p>
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                        {biz.description}
                      </p>

                      <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white/60 p-3 text-xs text-[var(--color-ink-muted)] sm:grid-cols-2">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span>
                            {biz.address_street}, {villageLabel}, Kec.{" "}
                            {biz.district?.name} ({biz.latitude.toFixed(5)},{" "}
                            {biz.longitude.toFixed(5)})
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span>WhatsApp: {biz.whatsapp_number}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div>
                          {biz.has_nib_doc ? (
                            <Button
                              variant="outline"
                              size="sm"
                              isLoading={nibLoadingId === biz.id}
                              onClick={() => handlePreviewNib(biz)}
                            >
                              <FileLock2 className="h-4 w-4 text-[var(--color-primary)]" />
                              Pratinjau Dokumen NIB (Privat)
                            </Button>
                          ) : (
                            <span className="text-[11px] italic text-[var(--color-ink-muted)]">
                              Tidak melampirkan berkas NIB (opsional)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              setNoteInput("");
                              setDecisionModal({
                                business: biz,
                                decision: "APPROVED",
                              });
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Setujui
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setNoteInput(biz.revision_note ?? "");
                              setDecisionModal({
                                business: biz,
                                decision: "REVISION",
                              });
                            }}
                          >
                            <RotateCcw className="h-4 w-4" />
                            Minta Revisi
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setNoteInput("");
                              setDecisionModal({
                                business: biz,
                                decision: "REJECTED",
                              });
                            }}
                          >
                            <XCircle className="h-4 w-4" />
                            Tolak
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setNoteInput("");
                              setDecisionModal({
                                business: biz,
                                decision: "INACTIVE",
                              });
                            }}
                          >
                            <PowerOff className="h-4 w-4" />
                            Nonaktifkan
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

      {/* Modal Pratinjau Signed URL NIB */}
      {nibPreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <div className="glass-panel w-full max-w-2xl rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-lg">
                  Dokumen NIB Privat — {nibPreview.businessName}
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Tautan aman sementara berlaku selama{" "}
                  {nibPreview.expires_in_seconds} detik.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNibPreview(null)}
                aria-label="Tutup pratinjau NIB"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-[var(--color-soft-tint)] px-3.5 py-2.5 text-xs">
                Nomor NIB:{" "}
                <strong className="font-mono">
                  {nibPreview.nib_number || "Tidak dicantumkan"}
                </strong>
              </div>

              {nibPreview.signed_url ? (
                nibPreview.mime_type === "application/pdf" ? (
                  <iframe
                    src={nibPreview.signed_url}
                    title="Pratinjau Dokumen NIB PDF"
                    className="h-80 w-full rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="max-h-80 overflow-auto rounded-xl border border-slate-200 bg-white p-2 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={nibPreview.signed_url}
                      alt="Dokumen NIB"
                      className="mx-auto max-h-72 rounded-lg object-contain"
                    />
                  </div>
                )
              ) : (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Pemilik hanya mencantumkan nomor NIB tanpa berkas unggahan.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                {nibPreview.signed_url && (
                  <a
                    href={nibPreview.signed_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4" />
                      Buka di Tab Baru
                    </Button>
                  </a>
                )}
                <Button size="sm" onClick={() => setNibPreview(null)}>
                  Tutup
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Keputusan Verifikasi */}
      {decisionModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleConfirmDecision}
            className="glass-panel w-full max-w-md rounded-2xl p-5 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--color-ink)]">
              {decisionModal.decision === "APPROVED"
                ? "Setujui & Tayangkan Usaha?"
                : decisionModal.decision === "REVISION"
                ? "Minta Revisi dari Pemilik"
                : decisionModal.decision === "REJECTED"
                ? "Tolak Pengajuan Usaha"
                : "Nonaktifkan Usaha"}
            </h3>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              Usaha: <strong>{decisionModal.business.name}</strong>
            </p>

            <div className="mt-4">
              <Textarea
                label={
                  decisionModal.decision === "REVISION" ||
                  decisionModal.decision === "REJECTED"
                    ? "Catatan / Alasan (Wajib, min. 5 karakter) *"
                    : "Catatan Tambahan (Opsional)"
                }
                placeholder="Tuliskan catatan yang jelas bagi pemilik usaha..."
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                required={
                  decisionModal.decision === "REVISION" ||
                  decisionModal.decision === "REJECTED"
                }
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDecisionModal(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                variant={
                  decisionModal.decision === "REJECTED" ? "danger" : "primary"
                }
                isLoading={submittingDecision}
              >
                Simpan Keputusan
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
