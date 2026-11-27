import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  FileLock2,
  FileSpreadsheet,
  LockKeyhole,
  ShieldCheck,
  Store,
} from "lucide-react";

interface AdminAuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const ADMIN_CAPABILITIES = [
  {
    icon: CheckCircle2,
    label: "Antrean Verifikasi Usaha",
    desc: "Tinjau pengajuan baru, minta revisi, atau terbitkan ke peta publik.",
  },
  {
    icon: FileLock2,
    label: "Audit Dokumen NIB Privat",
    desc: "Verifikasi legalitas usaha secara tertutup dengan tautan aman.",
  },
  {
    icon: FileSpreadsheet,
    label: "Rekap 318 Desa & 28 Kel.",
    desc: "Pantau sebaran 18 kecamatan dan ekspor laporan CSV/Excel.",
  },
];

export function AdminAuthLayout({
  title,
  subtitle,
  children,
}: AdminAuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-x-clip bg-gradient-to-br from-[#e7f0ec] via-[#eef5f2] to-[#e3eee8] px-3.5 py-5 pt-safe pb-safe sm:px-6 sm:py-8">
      {/* Pendar ambient zamrud halus agar konsisten dengan palet tenang */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -right-24 h-80 w-80 rounded-full bg-[#1f6e55]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-28 -left-24 h-80 w-80 rounded-full bg-[#4a8b71]/12 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-5xl space-y-3.5 sm:space-y-4">
        {/* Top Bar Ringkas Institusi */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 px-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#12372b] text-white shadow-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-100" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold tracking-tight text-[#0e2d23] sm:text-sm">
                PCNU &amp; LPNU Kabupaten Sidoarjo
              </p>
              <p className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                Konsol Verifikasi &amp; Audit Perekonomian
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1f6e55]/15 bg-white/85 px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] shadow-2xs backdrop-blur-sm transition hover:border-[#1f6e55]/30 hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#1f6e55]" aria-hidden="true" />
              Beranda
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1f6e55]/20 bg-[#edf5f1] px-3 py-1.5 text-xs font-semibold text-[#144334] shadow-2xs transition hover:bg-[#e1efe8]"
            >
              <Store className="h-3.5 w-3.5 text-[#1f6e55]" aria-hidden="true" />
              Portal Pemilik Usaha
            </Link>
          </div>
        </header>

        {/* Kartu Split Eksekutif: Formulir Kiri (Crisp White), Otoritas Kanan (Deep Forest) */}
        <main className="w-full overflow-hidden rounded-2xl border border-[#1f6e55]/15 bg-white shadow-[0_24px_60px_-24px_rgba(14,45,35,0.20)] sm:rounded-3xl lg:grid lg:grid-cols-12">
          {/* Header Strip Khusus Mobile (< lg) */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0e2d23] to-[#174838] px-4 py-3 text-white lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <ShieldCheck className="h-4 w-4 text-emerald-100" aria-hidden="true" />
              </span>
              <p className="truncate text-xs font-bold tracking-tight text-white">
                Portal Khusus Admin PCNU &amp; LPNU
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald-200/25 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-100">
              Internal
            </span>
          </div>

          {/* Kolom Kiri: Formulir Login Pengurus */}
          <div className="flex flex-col justify-between bg-white p-5 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald-200/80 bg-[#edf5f1] px-3 py-1 text-[11px] font-semibold text-[#144334]">
                  <span
                    className="h-2 w-2 rounded-full bg-[#1f6e55]"
                    aria-hidden="true"
                  />
                  Akses Pengurus Terotorisasi
                </span>
              </div>

              <div className="mb-5">
                <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-2xl">
                  {title}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
                  {subtitle}
                </p>
              </div>

              {children}
            </div>

            <div className="mt-6 flex items-start gap-2 border-t border-slate-100 pt-4 text-[11px] leading-relaxed text-[var(--color-ink-muted)] sm:text-xs">
              <LockKeyhole
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1f6e55]"
                aria-hidden="true"
              />
              <span>
                Akun Admin ditetapkan secara internal oleh PCNU &amp; LPNU
                Kabupaten Sidoarjo (tanpa pendaftaran umum).
              </span>
            </div>
          </div>

          {/* Kolom Kanan Desktop: Panel Otoritas Institusi */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0e2d23] via-[#143d30] to-[#1b5240] p-8 text-white lg:col-span-5 lg:flex xl:p-9">
            {/* Cincin arsitektural halus */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-28 h-72 w-72 rounded-full border border-white/10"
            />

            <div className="relative z-10 space-y-2.5">
              <p className="whitespace-nowrap text-[11px] font-semibold tracking-[0.14em] text-emerald-200/85 uppercase">
                OTORITAS DATA • 18 KECAMATAN
              </p>
              <h2 className="text-xl font-extrabold leading-snug tracking-tight text-white">
                Pusat Kurasi &amp; Validasi Ekonomi Warga NU
              </h2>
              <p className="text-xs leading-relaxed text-emerald-50/80">
                Kelola verifikasi usaha, audit dokumen legalitas, dan pantau peta
                perekonomian Nahdliyin se-Sidoarjo dalam satu konsol terpadu.
              </p>
            </div>

            <div className="relative z-10 my-6 space-y-3">
              {ADMIN_CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.07] p-3.5 backdrop-blur-xs"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <Icon
                        className="h-4 w-4 text-emerald-200"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">{item.label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-emerald-50/75">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/12 pt-4">
              <span className="text-[11px] font-semibold text-emerald-100/90">
                PCNU &amp; LPNU Kabupaten Sidoarjo
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300/25 bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                Sesi Terenkripsi
              </span>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
