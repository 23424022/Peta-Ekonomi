"use client";

import * as React from "react";
import { Download, FileSpreadsheet, FileText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import type { Category, District } from "@/types/database";

export default function AdminExportPage() {
  const { showToast } = useToast();
  const [districts, setDistricts] = React.useState<District[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);

  const [status, setStatus] = React.useState("APPROVED");
  const [districtId, setDistrictId] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [downloading, setDownloading] = React.useState<"csv" | "xlsx" | null>(
    null
  );

  React.useEffect(() => {
    async function loadFilters() {
      try {
        const [regRes, catRes] = await Promise.all([
          fetch("/api/master/regions"),
          fetch("/api/master/categories"),
        ]);
        const regJson = await regRes.json();
        const catJson = await catRes.json();
        if (regRes.ok && regJson.success) {
          setDistricts(regJson.data?.districts ?? []);
        }
        if (catRes.ok && catJson.success) {
          setCategories(catJson.data ?? []);
        }
      } catch {
        // Filter tetap bisa memakai default "Semua"
      }
    }
    void loadFilters();
  }, []);

  async function handleDownload(format: "csv" | "xlsx") {
    setDownloading(format);
    try {
      const params = new URLSearchParams({ format });
      if (status) params.set("status", status);
      if (districtId) params.set("district_id", districtId);
      if (categoryId) params.set("category_id", categoryId);

      const res = await fetch(`/api/admin/export?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        showToast({
          title: "Ekspor laporan gagal",
          description:
            err?.error?.message ??
            "Pastikan Anda masuk sebagai Admin LPNU yang aktif.",
          variant: "error",
        });
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `peta-perekonomian-nu-sidoarjo-${stamp}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showToast({
        title: `Berhasil mengunduh file ${format.toUpperCase()}`,
        variant: "success",
      });
    } catch {
      showToast({
        title: "Terjadi gangguan jaringan saat mengunduh",
        variant: "error",
      });
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-4">
        <Card className="p-4 sm:p-6">
          <div className="mb-4 border-b border-slate-200/70 pb-3">
            <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-lg">
              Unduh Laporan Direktori Usaha NU Sidoarjo
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Pilih filter data sebelum mengunduh dalam format CSV (UTF-8 BOM) atau Microsoft Excel (.xlsx).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                Status Verifikasi
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
              >
                <option value="ALL">Semua Status</option>
                <option value="APPROVED">Disetujui (Tayang Publik)</option>
                <option value="PENDING">Menunggu Verifikasi</option>
                <option value="REVISION">Perlu Revisi</option>
                <option value="REJECTED">Ditolak</option>
                <option value="INACTIVE">Nonaktif</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                Kecamatan Sidoarjo
              </label>
              <select
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
              >
                <option value="">Semua 18 Kecamatan</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    Kec. {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                Kategori Usaha
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-emerald-200/80 bg-[var(--color-soft-tint)] p-3 text-xs text-[var(--color-ink)]">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--color-primary)]">
              <ShieldCheck className="h-4 w-4" />
              Perlindungan Data NIB Privat
            </p>
            <p className="mt-0.5 text-[var(--color-ink-muted)]">
              Demi menjaga keamanan dokumen legalitas warga, kolom Nomor NIB dan tautan berkas NIB tidak pernah disertakan dalam file ekspor laporan.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              isLoading={downloading === "csv"}
              disabled={downloading !== null}
              onClick={() => handleDownload("csv")}
            >
              <FileText className="h-4 w-4" />
              Unduh Format CSV (.csv)
            </Button>
            <Button
              type="button"
              isLoading={downloading === "xlsx"}
              disabled={downloading !== null}
              onClick={() => handleDownload("xlsx")}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <Download className="h-4 w-4" />
              Unduh Format Excel (.xlsx)
            </Button>
          </div>
        </Card>
      </div>
  );
}
