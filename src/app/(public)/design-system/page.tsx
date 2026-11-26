"use client";

import * as React from "react";
import {
  Badge,
  BusinessStatusBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Input, Select, Textarea } from "@/components/ui/input";
import { CardSkeleton, TableRowSkeleton } from "@/components/ui/skeleton";
import { ConfirmDialog, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

const colorTokens = [
  { name: "Primary (Muted Emerald)", hex: "#1F6E55" },
  { name: "Primary Hover", hex: "#175441" },
  { name: "Secondary (Soft Sage)", hex: "#4A8B71" },
  { name: "Soft Tint Surface", hex: "#EDF6F2" },
  { name: "Background Canvas", hex: "#F7FAF8" },
  { name: "Heading Ink", hex: "#1E293B" },
];

export default function DesignSystemShowcasePage() {
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Badge tone="emerald">Design System — Tahap 3</Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--color-ink)]">
          Clean Liquid Glass &amp; Muted Emerald
        </h1>
        <p className="max-w-2xl text-sm text-[var(--color-ink-muted)]">
          Galeri komponen antarmuka reusable untuk halaman publik, Dashboard
          Pemilik Usaha, dan Dashboard Admin LPNU Kabupaten Sidoarjo.
        </p>
      </div>

      {/* Palet Warna */}
      <Card>
        <CardHeader>
          <CardTitle>Palet Token Warna</CardTitle>
          <CardDescription>
            Seluruh komponen merujuk token CSS di globals.css.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colorTokens.map((token) => (
            <div
              key={token.name}
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/80 p-3"
            >
              <span
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200"
                style={{ backgroundColor: token.hex }}
              />
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  {token.name}
                </p>
                <p className="text-xs font-mono text-[var(--color-ink-muted)]">
                  {token.hex}
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Tombol & Badge */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Varian Tombol &amp; Interaksi</CardTitle>
            <CardDescription>
              Tinggi minimum 44px untuk kenyamanan sentuh di Android TWA.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              onClick={() =>
                showToast({
                  title: "Usaha berhasil disimpan",
                  description: "Pengajuan Anda sedang menunggu verifikasi Admin.",
                  variant: "success",
                })
              }
            >
              Simpan &amp; Uji Toast
            </Button>
            <Button variant="secondary">Tombol Sekunder</Button>
            <Button variant="glass">Efek Liquid Glass</Button>
            <Button variant="outline">Tombol Garis</Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Uji Dialog Konfirmasi
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Badge Status Verifikasi &amp; Afiliasi</CardTitle>
            <CardDescription>
              Warna semantik lembut untuk 5 status pengajuan dan afiliasi NU.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <BusinessStatusBadge status="PENDING" />
              <BusinessStatusBadge status="APPROVED" />
              <BusinessStatusBadge status="REVISION" />
              <BusinessStatusBadge status="REJECTED" />
              <BusinessStatusBadge status="INACTIVE" />
            </div>
            <div className="flex flex-wrap gap-2">
              <NuAffiliationBadge affiliation="WARGA_NU" />
              <NuAffiliationBadge affiliation="SIMPATISAN_NU" />
              <NuAffiliationBadge affiliation="MITRA_NON_NU" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contoh Form & Validasi */}
      <Card>
        <CardHeader>
          <CardTitle>Komponen Formulir &amp; Validasi</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <FormField
            label="Nama Usaha"
            htmlFor="demo-nama"
            required
            hint="Gunakan nama usaha yang jelas dan mudah dikenali warga."
          >
            <Input id="demo-nama" placeholder="Contoh: Bakso Cak Sholeh" />
          </FormField>

          <FormField
            label="Kecamatan (Kabupaten Sidoarjo)"
            htmlFor="demo-kec"
            required
          >
            <Select id="demo-kec" defaultValue="sidoarjo">
              <option value="sidoarjo">Kecamatan Sidoarjo</option>
              <option value="waru">Kecamatan Waru</option>
              <option value="krian">Kecamatan Krian</option>
            </Select>
          </FormField>

          <FormField
            label="Nomor WhatsApp"
            htmlFor="demo-wa"
            required
            error="Format nomor WhatsApp harus diawali 08 atau +62."
          >
            <Input id="demo-wa" hasError defaultValue="12345" />
          </FormField>

          <FormField
            label="Deskripsi Singkat Usaha"
            htmlFor="demo-desc"
            hint="Maksimal 300 karakter."
          >
            <Textarea
              id="demo-desc"
              placeholder="Tuliskan keunggulan produk atau layanan usaha Anda..."
            />
          </FormField>
        </CardContent>
      </Card>

      {/* State Loading, Empty, Error */}
      <div className="grid gap-6 lg:grid-cols-3">
        <CardSkeleton />
        <EmptyState
          title="Belum Ada Data Usaha"
          description="Tambahkan usaha pertama Anda untuk mulai muncul di peta warga NU Sidoarjo."
          action={<Button variant="primary">Tambah Usaha</Button>}
        />
        <ErrorState
          onRetry={() =>
            showToast({
              title: "Memuat ulang data",
              description: "Permintaan ulang berhasil dipicu.",
              variant: "info",
            })
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Skeleton Tabel Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <TableRowSkeleton columns={4} />
          <TableRowSkeleton columns={4} />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Penghapusan Data"
        description="Apakah Anda yakin ingin menghapus data contoh ini? Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Hapus"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({
            title: "Konfirmasi dijalankan",
            description: "Dialog konfirmasi bekerja dengan baik.",
            variant: "success",
          });
        }}
      />
    </div>
  );
}
