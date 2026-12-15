"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileLock2,
  Flag,
  History,
  MapPin,
  Phone,
  PowerOff,
  RotateCcw,
  Store,
  X,
  XCircle,
} from "lucide-react";
import {
  Badge,
  BusinessScaleBadge,
  BusinessStatusBadge,
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import {
  MANAGER_ROLE_LABELS,
  PARTNERSHIP_NEED_LABELS,
  REPORT_TYPE_LABELS,
} from "@/lib/data/lpnu-taxonomy";
import { formatIndonesianDate } from "@/lib/utils";
import type {
  BusinessReportStatus,
  BusinessReportType,
  BusinessScale,
  BusinessStatus,
  InstitutionalAffiliation,
  ManagerRole,
  NuAffiliation,
  PartnershipNeed,
} from "@/types/database";

interface DuplicateHint {
  id: string;
  name: string;
  reason: string;
}

interface AdminBusinessItem {
  id: string;
  name: string;
  owner_name: string;
  address_street: string;
  whatsapp_number: string;
  description: string;
  nu_affiliation: NuAffiliation;
  subcategory?: string | null;
  business_scale?: BusinessScale | null;
  scale_basis?: string | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  manager_role?: ManagerRole | null;
  institution_name?: string | null;
  products_summary?: string | null;
  partnership_needs?: PartnershipNeed[];
  consent_accepted_at?: string | null;
  is_simulation?: boolean;
  potential_duplicates?: DuplicateHint[];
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

interface AdminReportItem {
  id: string;
  business_id: string;
  report_type: BusinessReportType;
  description: string;
  status: BusinessReportStatus;
  admin_note: string | null;
  created_at: string;
  business: { id: string; name: string; status: BusinessStatus } | null;
  reporter: { id: string; full_name: string; email: string } | null;
}

interface VerificationHistoryLog {
  id: string;
  old_status: BusinessStatus | null;
  new_status: BusinessStatus;
  note: string | null;
  created_at: string;
  actor: { id: string; full_name: string; role: string } | null;
}

interface NibPreviewData {
  businessName: string;
  nib_number: string | null;
  signed_url: string | null;
  mime_type: string | null;
  expires_in_seconds: number;
}

const QUEUE_TABS = [
  { value: "PENDING", label: "Menunggu", kpi: "Menunggu verifikasi", tone: "text-amber-700", dot: "bg-amber-500" },
  { value: "REVISION", label: "Perlu revisi", kpi: "Menunggu revisi pemilik", tone: "text-orange-700", dot: "bg-orange-500" },
  { value: "REJECTED", label: "Ditolak", kpi: "Ditolak", tone: "text-rose-700", dot: "bg-rose-500" },
  { value: "INACTIVE", label: "Nonaktif", kpi: "Nonaktif", tone: "text-slate-700", dot: "bg-slate-400" },
] as const;

type QueueStatus = (typeof QUEUE_TABS)[number]["value"];

export default function AdminVerificationQueuePage() {
  const { showToast } = useToast();
  const [viewMode, setViewMode] = React.useState<"queue" | "reports">("queue");
  const [statusFilter, setStatusFilter] = React.useState<BusinessStatus>(
    "PENDING"
  );
  const [items, setItems] = React.useState<AdminBusinessItem[]>([]);
  const [reports, setReports] = React.useState<AdminReportItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [nibPreview, setNibPreview] = React.useState<NibPreviewData | null>(
    null
  );
  const [nibLoadingId, setNibLoadingId] = React.useState<string | null>(null);

  const [historyModal, setHistoryModal] = React.useState<{
    businessName: string;
    logs: VerificationHistoryLog[];
    loading: boolean;
  } | null>(null);

  const [decisionModal, setDecisionModal] = React.useState<{
    business: AdminBusinessItem;
    decision: "APPROVED" | "REVISION" | "REJECTED" | "INACTIVE";
  } | null>(null);
  const [noteInput, setNoteInput] = React.useState("");
  const [submittingDecision, setSubmittingDecision] = React.useState(false);
  const [statusCounts, setStatusCounts] = React.useState<
    Partial<Record<QueueStatus, number>>
  >({});

  // Hitung jumlah per status dari endpoint yang sudah ada (meta.total, limit=1)
  const loadCounts = React.useCallback(async () => {
    const entries = await Promise.all(
      QUEUE_TABS.map(async (tab) => {
        try {
          const res = await fetch(
            `/api/admin/businesses?status=${tab.value}&limit=1`
          );
          const json = await res.json();
          if (!res.ok || !json.success) return [tab.value, undefined] as const;
          const total = Number(json?.meta?.total);
          return [tab.value, Number.isFinite(total) ? total : undefined] as const;
        } catch {
          return [tab.value, undefined] as const;
        }
      })
    );
    const next: Partial<Record<QueueStatus, number>> = {};
    for (const [key, value] of entries) {
      if (typeof value === "number") next[key] = value;
    }
    setStatusCounts(next);
  }, []);

  React.useEffect(() => {
    void loadCounts();
  }, [loadCounts]);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      if (viewMode === "reports") {
        const res = await fetch("/api/admin/reports");
        const json = await res.json();
        if (!res.ok || !json.success) {
          setErrorMessage(
            json?.error?.message ?? "Gagal memuat daftar laporan warga."
          );
          return;
        }
        setReports(json.data ?? []);
        return;
      }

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
  }, [viewMode, statusFilter]);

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

  async function handleOpenHistory(biz: AdminBusinessItem) {
    setHistoryModal({ businessName: biz.name, logs: [], loading: true });
    try {
      const res = await fetch(`/api/businesses/${biz.id}/history`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal memuat riwayat verifikasi",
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

  async function handleUpdateReportStatus(
    reportId: string,
    status: BusinessReportStatus
  ) {
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_id: reportId, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal memperbarui laporan",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }
      showToast({
        title: "Status laporan diperbarui",
        variant: "success",
      });
      await loadQueue();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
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
      await Promise.all([loadQueue(), loadCounts()]);
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setSubmittingDecision(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        {/* KPI per status */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUEUE_TABS.map((tab) => {
            const active = viewMode === "queue" && statusFilter === tab.value;
            const count = statusCounts[tab.value];
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setViewMode("queue");
                  setStatusFilter(tab.value);
                }}
                className={`cursor-pointer rounded-2xl border bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 sm:p-4 ${
                  active
                    ? "border-emerald-600/40 ring-1 ring-emerald-600/20"
                    : "border-slate-200/80 hover:border-emerald-600/30"
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} aria-hidden="true" />
                  {tab.kpi}
                </span>
                <span className={`mt-1.5 block font-mono text-2xl font-bold tabular-nums ${tab.tone}`}>
                  {typeof count === "number" ? count : "–"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab status & aksi */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-2">
          <div className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
            {QUEUE_TABS.map((opt) => {
              const active = viewMode === "queue" && statusFilter === opt.value;
              const count = statusCounts[opt.value];
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setViewMode("queue");
                    setStatusFilter(opt.value);
                  }}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                  {typeof count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                        active ? "bg-white text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}

            <span className="mx-1 h-5 w-px shrink-0 bg-slate-200" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setViewMode("reports")}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                viewMode === "reports"
                  ? "bg-amber-50 text-amber-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              Laporan warga
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void loadQueue();
              void loadCounts();
            }}
          >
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
        ) : viewMode === "reports" ? (
          reports.length === 0 ? (
            <EmptyState
              title="Belum ada laporan tutup/pindah/koreksi dari warga"
              description="Laporan perubahan kondisi usaha yang dikirim pengguna akan muncul di tab ini."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <Card key={rep.id} className="p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="revision">
                          {REPORT_TYPE_LABELS[rep.report_type] ?? rep.report_type}
                        </Badge>
                        <Badge
                          tone={
                            rep.status === "RESOLVED"
                              ? "approved"
                              : rep.status === "DISMISSED"
                              ? "inactive"
                              : "pending"
                          }
                        >
                          {rep.status}
                        </Badge>
                        <span className="text-xs text-[var(--color-ink-muted)]">
                          {formatIndonesianDate(rep.created_at)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[var(--color-ink)]">
                        {rep.business?.name ?? "Usaha"}
                      </p>
                      <p className="text-xs text-[var(--color-ink)]">
                        {rep.description}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Pelapor: {rep.reporter?.full_name ?? "-"} (
                        {rep.reporter?.email ?? "-"})
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateReportStatus(rep.id, "REVIEWED")}
                      >
                        Ditinjau
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleUpdateReportStatus(rep.id, "RESOLVED")}
                      >
                        Selesai
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleUpdateReportStatus(rep.id, "DISMISSED")}
                      >
                        Abaikan
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )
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
              const dupCount = biz.potential_duplicates?.length ?? 0;

              return (
                <Card key={biz.id} className="border-slate-200/80 p-4 sm:p-5">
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
                          {biz.business_scale && (
                            <BusinessScaleBadge scale={biz.business_scale} />
                          )}
                          {biz.institutional_affiliation && (
                            <InstitutionalAffiliationBadge
                              affiliation={biz.institutional_affiliation}
                            />
                          )}
                          <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            {biz.category?.name}
                            {biz.subcategory ? ` • ${biz.subcategory}` : ""}
                          </span>
                        </div>
                        <span className="text-xs tabular-nums text-slate-500">
                          Diajukan: {formatIndonesianDate(biz.submitted_at)}
                        </span>
                      </div>

                      {dupCount > 0 && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-2.5 text-xs text-rose-900">
                          <p className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                            Terdeteksi {dupCount} Potensi Duplikasi:
                          </p>
                          <ul className="mt-1 list-disc pl-5 text-xs">
                            {biz.potential_duplicates?.map((dup) => (
                              <li key={dup.id}>
                                <strong>{dup.name}</strong> — {dup.reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div>
                        <h3 className="text-base font-semibold tracking-tight text-slate-900">
                          {biz.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] sm:text-sm">
                          Penanggung jawab: <strong>{biz.owner_name}</strong>
                          {biz.manager_role
                            ? ` (${MANAGER_ROLE_LABELS[biz.manager_role]})`
                            : ""}{" "}
                          · Akun: {biz.owner?.email ?? "-"}
                        </p>
                        {biz.institution_name && (
                          <p className="text-xs font-medium text-[var(--color-primary)]">
                            Lembaga / Pesantren / Koperasi Induk:{" "}
                            {biz.institution_name}
                          </p>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                        {biz.description}
                      </p>

                      {biz.products_summary && (
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          <strong>Produk/Jasa:</strong> {biz.products_summary}
                        </p>
                      )}

                      {Array.isArray(biz.partnership_needs) &&
                        biz.partnership_needs.length > 0 && (
                          <p className="text-xs text-[var(--color-ink-muted)]">
                            <strong>Kebutuhan Kemitraan:</strong>{" "}
                            {biz.partnership_needs
                              .map((p) => PARTNERSHIP_NEED_LABELS[p] ?? p)
                              .join(", ")}
                          </p>
                        )}

                      <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs text-slate-600 sm:grid-cols-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:col-span-2">
                          Data publik
                        </p>
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span>
                            {biz.address_street}, {villageLabel}, Kec.{" "}
                            {biz.district?.name}{" "}
                            <span className="font-mono tabular-nums text-slate-500">
                              ({biz.latitude.toFixed(5)}, {biz.longitude.toFixed(5)})
                            </span>
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span className="tabular-nums">WhatsApp: {biz.whatsapp_number}</span>
                        </p>
                      </div>

                      {/* Dokumen legalitas (privat) dipisah dari data publik */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-white p-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            <FileLock2 className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">
                              Legalitas (NIB) · privat
                            </p>
                            <p className="text-xs text-slate-500">
                              {biz.has_nib_doc
                                ? "Hanya admin & pemilik yang bisa membuka."
                                : "Pemilik tidak melampirkan NIB (opsional)."}
                            </p>
                          </div>
                        </div>
                        {biz.has_nib_doc && (
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={nibLoadingId === biz.id}
                            onClick={() => handlePreviewNib(biz)}
                          >
                            <Eye className="h-4 w-4 text-[var(--color-primary)]" />
                            Lihat NIB
                          </Button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenHistory(biz)}
                          >
                            <History className="h-4 w-4 text-[var(--color-primary)]" />
                            Riwayat Verifikasi
                          </Button>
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

      {/* Modal Riwayat Verifikasi */}
      {historyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div className="glass-panel max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">
                  Riwayat Verifikasi — {historyModal.businessName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                aria-label="Tutup riwayat"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {historyModal.loading ? (
                <Skeleton className="h-24 rounded-xl" />
              ) : historyModal.logs.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Belum ada log verifikasi tercatat.
                </p>
              ) : (
                historyModal.logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <BusinessStatusBadge status={log.new_status} />
                      <span className="text-xs text-[var(--color-ink-muted)]">
                        {formatIndonesianDate(log.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[var(--color-ink)]">
                      {log.note ?? "-"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                      Petugas: {log.actor?.full_name ?? "Sistem"}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Signed URL NIB */}
      {nibPreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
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
