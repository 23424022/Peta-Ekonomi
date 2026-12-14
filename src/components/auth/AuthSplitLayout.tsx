import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Store,
} from "lucide-react";

export type AuthSplitMode = "owner" | "register" | "reset";

interface AuthSplitLayoutProps {
  mode: AuthSplitMode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const PUBLIC_FEATURES = [
  {
    icon: MapPin,
    label: "18 Kecamatan · 318 Desa & 28 Kel.",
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

export function AuthSplitLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthSplitLayoutProps) {
  const portalBadgeLabel =
    mode === "reset"
      ? "Pemulihan Akun Warga NU"
      : "Portal Warga & Pemilik Usaha NU";

  return (
    <div className="flex min-h-dvh w-full items-center justify-center px-3.5 py-8 pt-safe pb-safe sm:px-6 sm:py-10">
      <div className="glass-surface w-full max-w-4xl overflow-hidden rounded-2xl sm:rounded-3xl lg:grid lg:grid-cols-12">
        {/* Panel Kiri Desktop: Showcase Zamrud Tenang */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0d3b2d] via-[#145c46] to-[#1d6e55] p-8 text-white lg:col-span-5 lg:flex">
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
              <MapPin className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold tracking-[-0.02em] text-white">
                Peta Perekonomian NU Sidoarjo
              </p>
              <p className="text-xs text-emerald-100/90">PCNU &amp; LPNU</p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-5">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                Peta Perekonomian NU Sidoarjo
              </h2>
              <p className="text-sm leading-relaxed text-emerald-50/85">
                Daftarkan unit usaha Anda, dapatkan verifikasi resmi LPNU, dan
                jangkau masyarakat Sidoarjo dengan lebih mudah.
              </p>
            </div>

            <div className="space-y-3">
              {PUBLIC_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <Icon
                        className="h-4 w-4 text-emerald-100"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-emerald-50/80">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a84f]/40 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-50 backdrop-blur-sm">
              <Store className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
              PCNU &amp; LPNU Kabupaten Sidoarjo
            </span>
          </div>
        </aside>

        {/* Header Strip Ringkas khusus Mobile (< lg) */}
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0e4635] to-[#145c46] px-4 py-3 text-white lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
              <MapPin className="h-4 w-4 text-white" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-white">
                Peta Perekonomian NU Sidoarjo
              </p>
              <p className="truncate text-xs text-emerald-100/90">
                PCNU &amp; LPNU
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            Beranda
          </Link>
        </div>

        {/* Panel Form Kanan */}
        <div className="bg-white/90 p-5 backdrop-blur-xl sm:p-8 lg:col-span-7 lg:p-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-primary)] lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Beranda
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/18 bg-[var(--color-soft-tint)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              {portalBadgeLabel}
            </span>
          </div>

          <div className="mb-5">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink)] sm:text-[1.75rem]">
              {title}
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
