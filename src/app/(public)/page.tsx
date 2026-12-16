import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Compass,
  MessageSquare,
  Network,
  PlusCircle,
  ShieldCheck,
  Store,
} from "lucide-react";
import { BusinessCard } from "@/components/business/BusinessCard";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import { HomeHeroSearch } from "@/components/map/HomeHeroSearch";
import { SidoarjoHeroVectorMap } from "@/components/map/SidoarjoHeroVectorMap";
import { PROTOTYPE_DISTRICTS } from "@/lib/data/prototype-businesses";
import { getPublicHomepageData } from "@/lib/data/public-businesses";

export const dynamic = "force-dynamic";

const workflowSteps = [
  {
    number: "01",
    title: "Daftarkan & Perbarui Profil Usaha",
    description:
      "Pemilik mengisi profil usaha, subkategori, skala PP 7/2021, afiliasi kelembagaan, foto 1–3 buah, dan persetujuan data, serta dapat memperbarui atau mengonfirmasi status aktif kapan saja lewat Dashboard.",
    icon: Store,
  },
  {
    number: "02",
    title: "Verifikasi oleh Admin LPNU",
    description:
      "Pengurus LPNU/PCNU memeriksa keaslian data, kelayakan klasifikasi, foto, dan titik peta sebelum menerbitkan usaha agar informasi publik tetap tepercaya dan tercatat riwayatnya.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Pemetaan Potensi & Kemitraan",
    description:
      "Warga NU dapat menjelajahi peta interaktif, statistik 18 kecamatan, jaringan pesantren/koperasi NU, peluang kemitraan, serta menghubungi pelaku usaha via Chat Internal.",
    icon: MessageSquare,
  },
];

export default async function HomePage() {
  const { stats, categories, recommendedBusinesses, heroMapBusinesses } =
    await getPublicHomepageData();

  const showTrialBanner =
    stats.isPrototypeMode ||
    stats.hasSimulationData ||
    process.env.NEXT_PUBLIC_SHOW_TRIAL_DATA_BANNER === "true";

  const highlightedCategories = [...categories]
    .sort(
      (a, b) =>
        b.businessCount - a.businessCount || a.sort_order - b.sort_order
    )
    .slice(0, 8);

  return (
    <div className="mx-auto w-full max-w-7xl px-3.5 pt-3 pb-6 sm:px-6 sm:pt-7 sm:pb-10">
      {showTrialBanner && (
        <div className="mb-3 sm:mb-4">
          <SimulationDataBanner
            simulationCount={
              stats.simulationCount > 0 ? stats.simulationCount : undefined
            }
          />
        </div>
      )}

      {/* Hero Section: Deep Zamrud NU Forest Showcase (Rendah Silau, Kontras Elegan) */}
      <section className="relative w-full max-w-full overflow-hidden rounded-2xl border border-[#1f6a52]/60 bg-gradient-to-br from-[#0c3125] via-[#134a39] to-[#1a5f49] p-4 text-[#f4f8f5] shadow-[0_22px_50px_-18px_rgba(10,42,32,0.45)] sm:rounded-3xl sm:p-8 lg:p-10">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
        >
          <defs>
            <pattern
              id="nu-hero-grid"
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
          <rect width="100%" height="100%" fill="url(#nu-hero-grid)" />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#d4a84f]/15 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7">
            <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#ebc87a]/35 bg-[#ebc87a]/15 px-3 py-1 text-xs font-semibold leading-tight text-[#f6dc9c] backdrop-blur-sm">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-[#ebc87a]"
              />
              PCNU &amp; LPNU Kabupaten Sidoarjo
            </span>
            <h1 className="font-display text-balance text-[1.625rem] font-bold leading-[1.18] tracking-tight text-[#f4f8f5] sm:text-4xl lg:text-[2.625rem] lg:leading-[1.12]">
              Temukan dan Dukung{" "}
              <span className="text-[#ebc87a]">
                Usaha Warga NU
              </span>{" "}
              di Seluruh Sidoarjo
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100/85 sm:text-base">
              Direktori &amp; peta digital usaha warga Nahdliyin, pesantren, dan
              koperasi/BMT di {stats.totalDistricts} kecamatan ({stats.totalDesa}{" "}
              desa &amp; {stats.totalKelurahan} kelurahan) Sidoarjo.
            </p>

            <HomeHeroSearch
              businesses={heroMapBusinesses}
              districts={PROTOTYPE_DISTRICTS}
            />

            <div className="space-y-3 pt-0.5 sm:pt-1">
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link
                  href="/peta"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#f4f8f5] px-3.5 text-sm font-bold text-[#0f4131] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.3)] transition-all hover:bg-white sm:h-12 sm:w-auto sm:rounded-full sm:px-6 sm:text-[15px]"
                >
                  <Compass
                    className="h-4 w-4 shrink-0 text-[#145c46] sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                  <span className="truncate">Jelajahi Peta</span>
                </Link>
                <Link
                  href="/dashboard/usaha/baru"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/18 sm:h-12 sm:w-auto sm:rounded-full sm:px-6 sm:text-[15px]"
                >
                  <PlusCircle
                    className="h-4 w-4 shrink-0 text-[#ebc87a] sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                  <span className="truncate">Daftar Usaha</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-emerald-100/90 sm:text-sm">
                <Link
                  href="/statistik"
                  className="inline-flex items-center gap-1.5 rounded-lg py-0.5 transition-colors hover:text-[#ebc87a] hover:underline underline-offset-4"
                >
                  <BarChart3 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>Statistik Wilayah</span>
                </Link>
                <span aria-hidden="true" className="text-white/25">
                  &bull;
                </span>
                <Link
                  href="/jaringan"
                  className="inline-flex items-center gap-1.5 rounded-lg py-0.5 transition-colors hover:text-[#ebc87a] hover:underline underline-offset-4"
                >
                  <Network className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>Jaringan &amp; Kemitraan</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Kartu Pratinjau Peta Sidoarjo (Dark-Emerald Frosted Panel) */}
          <div className="min-w-0 lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#09241b]/45 p-3 backdrop-blur-md sm:rounded-3xl sm:p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-emerald-200/80">
                    Cakupan Wilayah Aktif
                  </p>
                  <p className="font-display text-base font-bold tracking-[-0.015em] text-white">
                    Kabupaten Sidoarjo
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-100">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-300"
                    aria-hidden="true"
                  />
                  Terverifikasi LPNU
                </span>
              </div>

              <SidoarjoHeroVectorMap
                businesses={heroMapBusinesses}
                totalDistricts={stats.totalDistricts}
                darkSurface
              />

              <div className="mt-2.5 grid grid-cols-3 divide-x divide-white/15 overflow-hidden rounded-xl border border-white/15 bg-white/10 text-center backdrop-blur-sm tabular-nums sm:mt-3 sm:rounded-2xl">
                <div className="px-1.5 py-2.5 sm:p-3">
                  <p className="font-mono text-lg font-bold tabular-nums text-white sm:text-[22px]">
                    {stats.totalBusinesses}
                  </p>
                  <p className="truncate text-xs font-medium text-emerald-100/80">
                    Usaha
                  </p>
                </div>
                <div className="px-1.5 py-2.5 sm:p-3">
                  <p className="font-mono text-lg font-bold tabular-nums text-white sm:text-[22px]">
                    {stats.totalDistricts}
                  </p>
                  <p className="truncate text-xs font-medium text-emerald-100/80">
                    Kecamatan
                  </p>
                </div>
                <div className="px-1.5 py-2.5 sm:p-3">
                  <p className="font-mono text-lg font-bold tabular-nums text-white sm:text-[22px]">
                    {stats.totalDesa + stats.totalKelurahan}
                  </p>
                  <p className="truncate text-xs font-medium text-emerald-100/80">
                    Desa &amp; Kel.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Usaha Pilihan dengan Kartu Jewel-Toned */}
      <section className="mt-8 space-y-3.5 sm:mt-11 sm:space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold leading-snug tracking-tight text-[#0e211a] sm:text-2xl">
              Kategori Usaha Pilihan
            </h2>
            <Link
              href="/peta"
              className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/35 sm:min-h-9 sm:px-4 sm:text-sm"
            >
              Semua
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-[#445b53]">
            Jelajahi bidang usaha warga NU terverifikasi di Sidoarjo.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
          {highlightedCategories.map((cat) => {
            const safeColor = /^#[0-9A-Fa-f]{6}$/.test(cat.marker_color)
              ? cat.marker_color
              : "#145c46";
            return (
              <Link
                key={cat.id}
                href={`/peta?kategori=${encodeURIComponent(cat.slug)}`}
                className="group block min-w-0"
              >
                <Card
                  className="h-full min-w-0 overflow-hidden rounded-xl border-[#c4d5cc] bg-[#f3f7f4] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#145c46]/40 group-hover:shadow-md"
                  style={{
                    borderTopColor: safeColor,
                    borderTopWidth: "3px",
                  }}
                >
                  <CardContent className="flex flex-col gap-2.5 p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition-transform duration-200 group-hover:scale-105"
                        style={{
                          backgroundColor: safeColor,
                          boxShadow: `0 8px 18px -6px ${safeColor}70`,
                        }}
                      >
                        <CategoryIcon
                          name={cat.icon_name}
                          className="h-4.5 w-4.5"
                        />
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#80968e] transition-colors group-hover:text-[var(--color-primary)]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="font-display line-clamp-2 text-[13px] font-bold leading-snug text-[#0e211a] sm:text-sm">
                        {cat.name}
                      </p>
                      <span className="inline-flex items-center rounded-md bg-[#e3eee8] px-2 py-0.5 text-xs font-semibold text-[#145c46]">
                        <span className="font-mono tabular-nums">
                          {cat.businessCount}
                        </span>
                        &nbsp;usaha
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Rekomendasi Usaha Terverifikasi */}
      <section className="mt-8 space-y-3.5 sm:mt-11 sm:space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold leading-snug tracking-tight text-[#0e211a] sm:text-2xl">
              Rekomendasi Usaha Terverifikasi
            </h2>
            <Link
              href="/peta"
              className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/35 sm:min-h-9 sm:px-4 sm:text-sm"
            >
              Lihat di Peta
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-[#445b53]">
            {stats.isPrototypeMode
              ? "Menampilkan direktori institusi dan unit usaha NU Kabupaten Sidoarjo sebelum koneksi Supabase diisi."
              : "Usaha warga NU yang telah diperiksa dan disetujui Admin LPNU."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {recommendedBusinesses.map((biz) => (
            <BusinessCard key={biz.id} business={biz} />
          ))}
        </div>
      </section>

      {/* Alur Pendataan & Pemetaan Usaha */}
      <section
        id="alur"
        className="mt-8 scroll-mt-24 space-y-3.5 sm:mt-11 sm:space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold leading-snug tracking-tight text-[#0e211a] sm:text-2xl">
            Alur Pendataan &amp; Pemetaan Usaha
          </h2>
          <p className="mt-1 text-sm text-[#445b53]">
            Dirancang ringkas untuk pelaku UMKM di desktop maupun HP.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3 md:gap-5">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <Card
                key={step.title}
                className="overflow-hidden rounded-2xl border-[#c4d5cc] bg-[#f3f7f4]"
              >
                <div className="flex items-center justify-between border-b border-[#cddcd4] bg-[#e4efe9] px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#145c46] text-white shadow-xs">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="inline-flex rounded-full border border-[#d4a84f]/40 bg-[#f5ecda] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#8a6521]">
                    {step.number}
                  </span>
                </div>
                <CardContent className="space-y-1.5 p-4">
                  <h3 className="font-display text-[15px] font-bold tracking-[-0.015em] text-[#0e211a] sm:text-base">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#445b53]">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
