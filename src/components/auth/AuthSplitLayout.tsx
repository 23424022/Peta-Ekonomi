import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  FileLock2,
  FileSpreadsheet,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Store,
} from "lucide-react";

export type AuthSplitMode = "owner" | "register" | "admin" | "reset";

interface AuthSplitLayoutProps {
  mode: AuthSplitMode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthSplitLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthSplitLayoutProps) {
  const isAdmin = mode === "admin";
  const showPortalSwitcher = mode === "owner" || mode === "admin";

  const features = isAdmin
    ? [
        {
          icon: ShieldCheck,
          label: "Antrean Verifikasi Terpusat",
          desc: "Tinjau pengajuan usaha warga NU se-Kabupaten Sidoarjo.",
        },
        {
          icon: FileLock2,
          label: "Audit NIB Privat Terenkripsi",
          desc: "Verifikasi legalitas secara tertutup dengan Signed URL aman.",
        },
        {
          icon: FileSpreadsheet,
          label: "Rekap & Ekspor CSV/Excel",
          desc: "Unduh laporan direktori per kecamatan & kategori.",
        },
      ]
    : [
        {
          icon: MapPin,
          label: "18 Kecamatan & 346 Desa/Kelurahan",
          desc: "Titik lokasi terpetakan akurat di seluruh Kabupaten Sidoarjo.",
        },
        {
          icon: CheckCircle2,
          label: "Verifikasi Resmi Admin LPNU",
          desc: "Usaha terkurasi tampil di peta publik direktori ekonomi NU.",
        },
        {
          icon: MessageSquare,
          label: "Chat Langsung dengan Pelaku Usaha",
          desc: "Terhubung cepat dengan pembeli dan mitra warga Nahdliyin.",
        },
      ];

  return (
    <div className="flex min-h-dvh w-full items-start justify-center px-3.5 py-5 pt-safe pb-safe sm:items-center sm:px-6 sm:py-8">
      <div className="glass-surface w-full max-w-4xl overflow-hidden rounded-2xl sm:rounded-3xl lg:grid lg:grid-cols-12">
        {/* Panel Kiri Desktop: Showcase Zamrud Tenang */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#134435] via-[#1f6e55] to-[#27785d] p-8 text-white lg:col-span-5 lg:flex">
          {/* Pola kisi halus dekoratif */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
          >
            <defs>
              <pattern
                id="nu-auth-grid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#nu-auth-grid)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/15 blur-2xl"
          />

          <div className="relative z-10 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              {isAdmin ? (
                <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
              ) : (
                <MapPin className="h-5 w-5 text-white" aria-hidden="true" />
              )}
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-white">
                Peta Perekonomian NU
              </p>
              <p className="text-xs text-emerald-100/90">Kabupaten Sidoarjo</p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold leading-snug tracking-tight text-white">
                {isAdmin
                  ? "Pusat Verifikasi & Data Ekonomi Nahdliyin"
                  : "Satu Peta Ekonomi Warga NU Sidoarjo"}
              </h2>
              <p className="text-xs leading-relaxed text-emerald-50/85">
                {isAdmin
                  ? "Pantau sebaran UMKM warga NU, verifikasi berkas secara aman, dan kelola data 18 kecamatan dalam satu panel."
                  : "Daftarkan unit usaha Anda, dapatkan verifikasi resmi LPNU, dan jangkau masyarakat Sidoarjo dengan lebih mudah."}
              </p>
            </div>

            <div className="space-y-3">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <Icon className="h-4 w-4 text-emerald-100" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{item.label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-emerald-50/80">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-50 backdrop-blur-sm">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              PCNU &amp; LPNU Kabupaten Sidoarjo
            </span>
          </div>
        </aside>

        {/* Header Strip Ringkas khusus Mobile (< lg) */}
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#175441] to-[#1f6e55] px-4 py-3 text-white lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
              {isAdmin ? (
                <ShieldCheck className="h-4 w-4 text-white" aria-hidden="true" />
              ) : (
                <MapPin className="h-4 w-4 text-white" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-white">
                Peta Perekonomian NU
              </p>
              <p className="truncate text-[10px] text-emerald-100/90">
                Kabupaten Sidoarjo
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            Beranda
          </Link>
        </div>

        {/* Panel Form Kanan */}
        <div className="bg-white/75 p-5 backdrop-blur-xl sm:p-8 lg:col-span-7 lg:p-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-primary)] lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Beranda
            </Link>

            {showPortalSwitcher && (
              <div
                role="navigation"
                aria-label="Pilih Portal Masuk"
                className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200/80 bg-[#edf5f1]/90 p-1 lg:w-auto"
              >
                <Link
                  href="/login"
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                    mode === "owner"
                      ? "bg-white text-[var(--color-primary)] shadow-xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Pemilik Usaha
                </Link>
                <Link
                  href="/admin/login"
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                    mode === "admin"
                      ? "bg-white text-[var(--color-primary)] shadow-xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin PCNU
                </Link>
              </div>
            )}
          </div>

          <div className="mb-5">
            <h1 className="text-lg font-extrabold tracking-tight text-[var(--color-ink)] sm:text-2xl">
              {title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
