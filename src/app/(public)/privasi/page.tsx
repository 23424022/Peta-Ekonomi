import Link from "next/link";
import { EyeOff, FileLock2, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function PrivasiPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-3 pt-4 pb-12 sm:px-6 sm:pt-7">
      <section className="glass-surface rounded-3xl p-5 sm:p-8">
        <Badge tone="emerald">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Tata Kelola Data &amp; UU PDP Nomor 27 Tahun 2022
        </Badge>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl">
          Kebijakan Privasi &amp; Pelindungan Data Peta Perekonomian NU Sidoarjo
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
          Platform ini dikelola oleh PCNU dan Lembaga Perekonomian Nahdlatul Ulama
          (LPNU) Kabupaten Sidoarjo sebagai pusat data, pemetaan potensi, dan
          pengembangan ekosistem ekonomi warga Nahdliyin.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl">
          <CardContent className="space-y-2.5 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <UserCheck className="h-4 w-4 text-[var(--color-primary)]" />
              Data yang Ditampilkan ke Publik
            </h2>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Hanya usaha berstatus <strong>Terverifikasi (APPROVED)</strong> yang
              ditampilkan pada peta publik. Informasi yang tampil meliputi nama
              usaha, kategori, subkategori, skala usaha, afiliasi kelembagaan,
              alamat tempat usaha, titik koordinat, foto usaha, deskripsi, produk,
              status legalitas (tanpa nomor), dan kebutuhan kemitraan.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="space-y-2.5 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <FileLock2 className="h-4 w-4 text-[var(--color-primary)]" />
              Data Internal &amp; Dokumen Privat
            </h2>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Nomor Induk Berusaha (NIB), salinan berkas legalitas di bucket
              privat, email akun pengguna, serta log verifikasi internal
              <strong> tidak pernah ditampilkan ke publik</strong> dan hanya dapat
              diakses pemilik usaha terkait serta Admin PCNU/LPNU melalui tautan
              sementara terenkripsi.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="space-y-2.5 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <EyeOff className="h-4 w-4 text-[var(--color-primary)]" />
              Kontrol Privasi oleh Pemilik Usaha
            </h2>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Pemilik usaha dapat mengatur melalui formulir apakah nomor WhatsApp
              usaha dan rentang jumlah tenaga kerja boleh ditampilkan di halaman
              publik. Bila disembunyikan, komunikasi tetap berjalan aman lewat Chat
              Internal aplikasi.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="space-y-2.5 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <Lock className="h-4 w-4 text-[var(--color-primary)]" />
              Hak Koreksi, Penonaktifan &amp; Penghapusan
            </h2>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Pemilik usaha dapat memperbarui profil, mengonfirmasi keakuratan data,
              menonaktifkan usaha yang sudah tutup, atau menghapus data usaha
              kapan saja melalui{" "}
              <Link
                href="/dashboard/usaha"
                className="font-semibold text-[var(--color-primary)] underline"
              >
                Dashboard Pemilik Usaha
              </Link>
              . Warga juga dapat melaporkan usaha tutup/pindah melalui tombol
              laporan pada halaman detail usaha.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="space-y-2 p-5 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
          <h2 className="flex items-center gap-2 font-bold text-[var(--color-ink)]">
            <Mail className="h-4 w-4 text-[var(--color-primary)]" />
            Kontak Pengelola Data (PCNU &amp; LPNU Kabupaten Sidoarjo)
          </h2>
          <p>
            Untuk permintaan koreksi data kelembagaan, pencabutan persetujuan,
            atau penghapusan akun permanen sesuai Undang-Undang Nomor 27 Tahun
            2022 tentang Pelindungan Data Pribadi, silakan hubungi pengelola resmi
            LPNU Kabupaten Sidoarjo melalui Sekretariat PCNU Sidoarjo atau
            laporkan langsung melalui akun Anda di aplikasi.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
