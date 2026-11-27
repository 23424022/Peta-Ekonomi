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
    <div className="flex min-h-dvh w-full items-start justify-center px-3.5 py-6 pt-safe pb-safe sm:items-center sm:px-6 sm:py-10">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-emerald-950/15 bg-white/95 shadow-[0_24px_60px_-20px_rgba(13,36,29,0.22)] backdrop-blur-xl sm:rounded-3xl">
        {/* Banner Otoritas Internal PCNU & LPNU */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#0d241d] via-[#13352a] to-[#1a4939] px-5 py-5 text-white sm:px-7 sm:py-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-50 uppercase sm:text-[11px]">
              <LockKeyhole className="h-3 w-3 text-emerald-200" aria-hidden="true" />
              Portal Internal Pengurus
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
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                Portal Khusus Admin PCNU &amp; LPNU
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-100/85 sm:text-xs">
                Kabupaten Sidoarjo • Akses Terbatas Pengurus Terotorisasi
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
            {ADMIN_SCOPES.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-emerald-50/90 sm:text-[11px]"
                >
                  <Icon className="h-3 w-3 text-emerald-200" aria-hidden="true" />
                  {item.label}
                </span>
              );
            })}
          </div>
        </header>

        {/* Formulir Masuk Admin */}
        <div className="px-5 py-5 sm:px-7 sm:py-6">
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

        {/* Footer Keamanan Halus */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-[#f4f8f6] px-5 py-3.5 text-[11px] text-[var(--color-ink-muted)] sm:px-7 sm:text-xs">
          <span>Bukan pengurus PCNU/LPNU?</span>
          <Link
            href="/login"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            Masuk sebagai Pemilik Usaha &rarr;
          </Link>
        </footer>
      </div>
    </div>
  );
}
