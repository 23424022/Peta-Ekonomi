"use client";

import * as React from "react";
import Link from "next/link";
import { Flag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { REPORT_TYPE_OPTIONS } from "@/lib/data/lpnu-taxonomy";
import type { BusinessReportType } from "@/types/database";

export function BusinessReportButton({
  businessId,
  businessName,
  disabled = false,
}: {
  businessId: string;
  businessName: string;
  disabled?: boolean;
}) {
  const { showToast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [reportType, setReportType] =
    React.useState<BusinessReportType>("KOREKSI_DATA");
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [needsLogin, setNeedsLogin] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (description.trim().length < 5) {
      showToast({
        title: "Keterangan terlalu singkat",
        description: "Jelaskan kondisi usaha atau koreksi minimal 5 karakter.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    setNeedsLogin(false);
    try {
      const res = await fetch(`/api/businesses/${businessId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_type: reportType,
          description: description.trim(),
        }),
      });
      const json = await res.json();

      if (res.status === 401) {
        setNeedsLogin(true);
        return;
      }

      if (!res.ok || !json.success) {
        showToast({
          title: "Laporan gagal dikirim",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Laporan diterima Admin LPNU",
        description: `Terima kasih. Laporan mengenai "${businessName}" akan diperiksa oleh Admin.`,
        variant: "success",
      });
      setOpen(false);
      setDescription("");
    } catch {
      showToast({
        title: "Gangguan jaringan",
        description: "Tidak dapat terhubung ke server.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (disabled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[var(--color-ink-muted)] transition-colors hover:bg-white hover:text-[var(--color-ink)]"
      >
        <Flag className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        Laporkan Usaha Tutup / Pindah / Koreksi
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
          <div className="glass-surface w-full max-w-md rounded-2xl p-5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">
                  Laporkan Pembaruan / Koreksi Data
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Usaha: <strong>{businessName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-white/70"
                aria-label="Tutup modal laporan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {needsLogin ? (
              <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-950">
                <p>
                  Untuk menjaga validitas laporan, silakan masuk terlebih dahulu
                  sebelum mengirim laporan kondisi usaha.
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    Tutup
                  </Button>
                  <Link href={`/login?next=/usaha/${encodeURIComponent(businessId)}`}>
                    <Button type="button" size="sm">
                      Masuk Akun
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="report-type-select"
                    className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm"
                  >
                    Jenis Laporan
                  </label>
                  <Select
                    id="report-type-select"
                    value={reportType}
                    onChange={(e) =>
                      setReportType(e.target.value as BusinessReportType)
                    }
                  >
                    {REPORT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <Textarea
                  label="Keterangan / Detail Koreksi"
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Toko sudah pindah ke ruko sebelah utara atau nomor kontak berubah."
                  required
                />

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => setOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button type="submit" size="sm" isLoading={submitting}>
                    Kirim Laporan
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
