"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  FlaskConical,
  MapPin,
  Power,
  PowerOff,
  Search,
  Trash2,
} from "lucide-react";
import {
  Badge,
  BusinessScaleBadge,
  BusinessStatusBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { BUSINESS_SCALE_OPTIONS } from "@/lib/data/lpnu-taxonomy";
import { formatIndonesianDate } from "@/lib/utils";
import type {
  BusinessScale,
  BusinessStatus,
  District,
  NuAffiliation,
} from "@/types/database";

interface AdminBusinessRow {
  id: string;
  name: string;
  owner_name: string;
  whatsapp_number: string;
  nu_affiliation: NuAffiliation;
  business_scale?: BusinessScale | null;
  is_simulation?: boolean;
  source?: string;
  external_id?: string | null;
  last_synced_at?: string | null;
  needs_map_pin?: boolean;
  status: BusinessStatus;
  submitted_at: string;
  category: { id: string; name: string };
  district: { id: string; name: string };
  village: { id: string; name: string; type: string };
}

function AdminAllBusinessesContent() {
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const [items, setItems] = React.useState<AdminBusinessRow[]>([]);
  const [districts, setDistricts] = React.useState<District[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("");
  const [districtFilter, setDistrictFilter] = React.useState("");
  const [scaleFilter, setScaleFilter] = React.useState("");
  const [simulationFilter, setSimulationFilter] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState(
    () => searchParams.get("source") ?? ""
  );
  const [needsPinOnly, setNeedsPinOnly] = React.useState(
    () => searchParams.get("needs_map_pin") === "true"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<AdminBusinessRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams({ limit: "60" });
      if (statusFilter) params.set("status", statusFilter);
      if (districtFilter) params.set("district_id", districtFilter);
      if (scaleFilter) params.set("business_scale", scaleFilter);
      if (simulationFilter) params.set("is_simulation", simulationFilter);
      if (sourceFilter) params.set("source", sourceFilter);
      if (needsPinOnly) params.set("needs_map_pin", "true");
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const [bizRes, regRes] = await Promise.all([
        fetch(`/api/admin/businesses?${params.toString()}`),
        districts.length === 0
          ? fetch("/api/master/regions")
          : Promise.resolve(null),
      ]);

      const bizJson = await bizRes.json();
      if (!bizRes.ok || !bizJson.success) {
        setErrorMessage(
          bizJson?.error?.message ?? "Gagal memuat daftar seluruh usaha."
        );
        return;
      }

      setItems(bizJson.data ?? []);

      if (regRes && regRes.ok) {
        const regJson = await regRes.json();
        if (regJson.success) {
          setDistricts(regJson.data?.districts ?? []);
        }
      }
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [
    statusFilter,
    districtFilter,
    scaleFilter,
    simulationFilter,
    sourceFilter,
    needsPinOnly,
    searchQuery,
    districts.length,
  ]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleToggleStatus(
    biz: AdminBusinessRow,
    decision: "APPROVED" | "INACTIVE"
  ) {
    setTogglingId(biz.id);
    try {
      const res = await fetch(`/api/admin/businesses/${biz.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          note:
            decision === "APPROVED"
              ? "Usaha diaktifkan kembali oleh Admin PCNU."
              : "Usaha dinonaktifkan sementara oleh Admin PCNU.",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal mengubah status usaha",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }
      showToast({
        title:
          decision === "APPROVED"
            ? "Usaha diaktifkan kembali"
            : "Usaha dinonaktifkan",
        description:
          decision === "APPROVED"
            ? `"${biz.name}" kembali tayang di peta publik.`
            : `"${biz.name}" disembunyikan dari peta publik.`,
        variant: "success",
      });
      await loadData();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleToggleSimulation(biz: AdminBusinessRow) {
    const nextSim = !Boolean(biz.is_simulation);
    setTogglingId(biz.id);
    try {
      const res = await fetch(`/api/businesses/${biz.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_simulation: nextSim }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal mengubah penanda data uji coba",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }
      showToast({
        title: nextSim
          ? "Ditandai sebagai Data Simulasi"
          : "Ditandai sebagai Data Riil",
        description: nextSim
          ? `"${biz.name}" dipisahkan dari statistik resmi PCNU/LPNU.`
          : `"${biz.name}" kini masuk ke dalam statistik resmi.`,
        variant: "success",
      });
      await loadData();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/businesses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal menghapus usaha",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }
      showToast({
        title: "Data usaha dihapus",
        description: `"${deleteTarget.name}" telah dihapus permanen.`,
        variant: "success",
      });
      setDeleteTarget(null);
      await loadData();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <Card className="p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="sm:col-span-2">
              <Input
                placeholder="Cari nama usaha, pemilik, atau jalan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                rightIcon={<Search className="h-4 w-4 text-slate-400" />}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
            >
              <option value="">Semua Status</option>
              <option value="APPROVED">Disetujui</option>
              <option value="PENDING">Menunggu Verifikasi</option>
              <option value="REVISION">Perlu Revisi</option>
              <option value="REJECTED">Ditolak</option>
              <option value="INACTIVE">Nonaktif</option>
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
            >
              <option value="">Semua Kecamatan</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  Kec. {d.name}
                </option>
              ))}
            </select>

            <select
              value={scaleFilter}
              onChange={(e) => setScaleFilter(e.target.value)}
              className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
            >
              <option value="">Semua Skala</option>
              {BUSINESS_SCALE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={simulationFilter}
              onChange={(e) => setSimulationFilter(e.target.value)}
              className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
            >
              <option value="">Semua Jenis Data</option>
              <option value="false">Hanya Data Riil</option>
              <option value="true">Hanya Data Simulasi</option>
            </select>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="glass-input h-9 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none"
            >
              <option value="">Semua Sumber Data</option>
              <option value="mandiri">Pendaftaran Mandiri</option>
              <option value="sitasnuda">Sync SITASNUDA</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant={needsPinOnly ? "primary" : "outline"}
              onClick={() => setNeedsPinOnly((prev) => !prev)}
            >
              <MapPin className="h-3.5 w-3.5" />
              Perlu Pin Peta
            </Button>
          </div>
        </Card>

        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadData} />
        ) : items.length === 0 ? (
          <EmptyState
            title="Data usaha tidak ditemukan"
            description="Coba ubah kata kunci pencarian atau reset filter wilayah dan status."
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((biz) => (
              <Card key={biz.id} className="p-3.5 sm:p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <BusinessStatusBadge status={biz.status} />
                      <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                      {biz.business_scale && (
                        <BusinessScaleBadge scale={biz.business_scale} />
                      )}
                      {biz.is_simulation && (
                        <Badge tone="revision">Data Simulasi / Uji Coba</Badge>
                      )}
                      {biz.source === "sitasnuda" && (
                        <Badge tone="emerald">SITASNUDA</Badge>
                      )}
                      {biz.needs_map_pin && (
                        <Badge tone="revision">
                          <MapPin className="h-3 w-3" />
                          Perlu Pin Peta
                        </Badge>
                      )}
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-ink-muted)]">
                        {biz.category?.name}
                      </span>
                    </div>
                    <h3 className="truncate text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                      {biz.name}
                    </h3>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                      <span>Pemilik: {biz.owner_name}</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        Kec. {biz.district?.name}
                      </span>
                      <span>
                        Terdaftar: {formatIndonesianDate(biz.submitted_at)}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {biz.status === "APPROVED" && (
                      <Link href={`/usaha/${biz.id}`} target="_blank">
                        <Button variant="outline" size="sm">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Detail
                        </Button>
                      </Link>
                    )}
                    <Link href={`/admin/usaha/${biz.id}/edit`}>
                      <Button variant="secondary" size="sm">
                        Kelola
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={togglingId === biz.id}
                      onClick={() => handleToggleSimulation(biz)}
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      {biz.is_simulation ? "Jadikan Riil" : "Tandai Simulasi"}
                    </Button>
                    {biz.status === "APPROVED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={togglingId === biz.id}
                        onClick={() => handleToggleStatus(biz, "INACTIVE")}
                      >
                        <PowerOff className="h-3.5 w-3.5" />
                        Nonaktifkan
                      </Button>
                    )}
                    {biz.status === "INACTIVE" && (
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={togglingId === biz.id}
                        onClick={() => handleToggleStatus(biz, "APPROVED")}
                      >
                        <Power className="h-3.5 w-3.5" />
                        Aktifkan
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(biz)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Usaha Permanen?"
        description={`Usaha "${deleteTarget?.name}" beserta foto dan dokumen terkait akan dihapus permanen oleh Admin.`}
        confirmLabel="Ya, Hapus Permanen"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

export default function AdminAllBusinessesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      }
    >
      <AdminAllBusinessesContent />
    </React.Suspense>
  );
}
