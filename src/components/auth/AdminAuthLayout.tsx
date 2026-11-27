import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  FileLock2,
  FileSpreadsheet,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

interface AdminAuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const ADMIN_SCOPES = [
  { icon: CheckCircle2, label: "Verifikasi Usaha" },
  { icon: FileLock2, label: "Audit NIB Privat" },
  { icon: FileSpreadsheet, label: "Rekap 18 Kecamatan" },
];

export function AdminAuthLayout({
  title,
  subtitle,
  children,
}: AdminAuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh w-full items-start justify-center overflow-hidden bg-gradient-to-br from-[#071511] via-[#0c231c] to-[#123329] px-3.5 py-6 pt-safe pb-safe sm:items-center sm:px-6 sm:py-10">
      {/* Latar konsol internal dengan pola kisi & pendar zamrud tenang */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full text-emerald-100 opacity-[0.045]"
      >
        <defs>
          <pattern
            id="nu-admin-console-grid"
            width="36"
            height="36"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 36 0 L 0 0 0 36"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#nu-admin-console-grid)" />
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#1f6e55]/30 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-emerald-400/20 bg-white/95 shadow-[0_28px_70px_-18px_rgba(3,12,9,0.72)] backdrop-blur-xl sm:rounded-3xl">
        {/* Banner Otoritas Internal PCNU & LPNU */}
        <header className="relative overflow-hidden border-b border-emerald-950/15 bg-gradient-to-br from-[#0a1d17] via-[#102e24] to-[#174234] px-5 py-5 text-white sm:px-7 sm:py-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-emerald-400/10 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-100 uppercase sm:text-[11px]">
              <LockKeyhole className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              INTERNAL ACCESS • PCNU &amp; LPNU SIDOARJO
            </span>
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Beranda
            </Link>
          </div>

          <div className="relative z-10 mt-4 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-500/15 backdrop-blur-md">
              <ShieldCheck className="h-5 w-5 text-emerald-200" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                Portal Khusus Admin PCNU &amp; LPNU
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-100/80 sm:text-xs">
                Konsol Verifikasi &amp; Audit Data Perekonomian Sidoarjo
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
            {ADMIN_SCOPES.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/15 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-emerald-50/90 sm:text-[11px]"
                >
                  <Icon className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  {item.label}
                </span>
              );
            })}
          </div>
        </header>

        {/* Formulir Masuk Admin */}
        <div className="bg-white px-5 py-5 sm:px-7 sm:py-6">
          <div className="mb-4">
            <h1 className="text-lg font-extrabold tracking-tight text-[var(--color-ink)] sm:text-xl">
              {title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              {subtitle}
            </p>
          </div>

          {children}
        </div>

        {/* Footer Konsol Internal */}
        <footer className="space-y-1.5 border-t border-slate-200/80 bg-[#edf5f1] px-5 py-3.5 text-[11px] text-[var(--color-ink-muted)] sm:px-7 sm:text-xs">
          <p className="font-medium text-[#134435]">
            Akun Admin ditetapkan internal oleh PCNU/LPNU (tanpa pendaftaran umum).
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Bukan pengurus verifikator?</span>
            <Link
              href="/login"
              className="font-semibold text-[#1f6e55] hover:underline"
            >
              Buka Portal Pemilik Usaha &rarr;
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
