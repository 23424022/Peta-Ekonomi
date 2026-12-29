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
import { HomepageExploreSection } from "@/components/home/HomepageExploreSection";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import { HomeHeroSearch } from "@/components/map/HomeHeroSearch";
import { SidoarjoHeroVectorMap } from "@/components/map/SidoarjoHeroVectorMap";
import { PROTOTYPE_DISTRICTS } from "@/lib/data/prototype-businesses";
import { getPublicHomepageData } from "@/lib/data/public-businesses";

export const revalidate = 60;

const MOBILE_CATEGORY_SHORT_LABELS: Record<string, string> = {
  "pendidikan-pelatihan": "Pendidikan",
  "lembaga-koperasi-nu": "Koperasi & BMT",
  "toko-kelontong-sembako": "Kelontong",
  "bengkel-otomotif": "Bengkel",
  "kesehatan-herbal": "Kesehatan",
  "pertanian-perikanan-olahan": "Pertanian",
  "kuliner-minuman": "Kuliner",
  "jasa-bangunan-properti": "Bangunan",
};

function getMobileCategoryLabel(slug: string, name: string): string {
  if (MOBILE_CATEGORY_SHORT_LABELS[slug]) {
    return MOBILE_CATEGORY_SHORT_LABELS[slug];
  }
  const lower = name.toLowerCase();
  if (lower.includes("pendidikan")) return "Pendidikan";
  if (lower.includes("koperasi") || lower.includes("bmt")) return "Koperasi & BMT";
  if (lower.includes("kelontong") || lower.includes("sembako")) return "Kelontong";
  if (lower.includes("bengkel") || lower.includes("otomotif")) return "Bengkel";
  if (lower.includes("kesehatan") || lower.includes("herbal")) return "Kesehatan";
  if (lower.includes("pertanian") || lower.includes("perikanan")) return "Pertanian";
  if (lower.includes("kuliner") || lower.includes("minuman")) return "Kuliner";
  if (lower.includes("bangunan") || lower.includes("properti")) return "Bangunan";
  return name.split(/[\s,&/]+/)[0] || name;
}

const workflowSteps = [
  {
    number: "01",
    title: "Daftarkan & Perbarui Profil Usaha",
    description:
      "Pemilik mengisi profil usaha, kategori, skala, afiliasi, serta foto usaha lewat Dashboard.",
    icon: Store,
  },
  {
    number: "02",
    title: "Verifikasi oleh Admin LPNU",
    description:
      "Pengurus LPNU/PCNU memeriksa keaslian data dan titik peta sebelum usaha diterbitkan.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Pemetaan Potensi & Kemitraan",
    description:
      "Warga NU menjelajahi peta interaktif 18 kecamatan dan terhubung langsung via Chat Internal.",
    icon: MessageSquare,
  },
];

export default async function HomePage() {
  const { stats, categories, heroMapBusinesses } =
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

  const totalDesaKelurahan = stats.totalDesa + stats.totalKelurahan;

  return (
    <div className="mx-auto w-full max-w-7xl pt-2.5 pb-6 md:px-6 md:pt-6 md:pb-12">
      {showTrialBanner && (
        <div className="mx-4 mb-2 md:mx-0 md:mb-4">
          <SimulationDataBanner
            simulationCount={
              stats.simulationCount > 0 ? stats.simulationCount : undefined
            }
          />
        </div>
      )}

      {/* Hero Section: Hijau Emerald NU Segar (#064E3B -> #047857) dengan aksen mint lembut */}
      <section className="relative mx-4 overflow-hidden rounded-2xl border border-[#059669]/35 bg-gradient-to-br from-[#064E3B] to-[#047857] p-3.5 text-white shadow-[0_18px_42px_-18px_rgba(6,78,59,0.4)] md:mx-0 md:rounded-3xl md:px-10 md:py-8">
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
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-8">
          {/* Kolom Kiri */}
          <div className="min-w-0 space-y-2.5 md:col-span-7 md:space-y-4">
            <span className="hidden max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold leading-tight text-emerald-50 backdrop-blur-sm md:inline-flex">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-200"
              />
              PCNU &amp; LPNU Kabupaten Sidoarjo
            </span>

            {/* Mobile: 1 baris judul kecil rapi sejajar badge LPNU */}
            <div className="flex items-center justify-between gap-2 md:hidden">
              <h1 className="font-display truncate text-[15px] font-bold leading-tight tracking-tight text-white">
                Peta Usaha{" "}
                <span className="font-semibold text-emerald-100">Warga NU</span>
              </h1>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/30 bg-white/10 px-2 py-0.5 text-[9.5px] font-semibold text-emerald-50">
                <CheckCircle2
                  className="h-2.5 w-2.5 text-emerald-200"
                  aria-hidden="true"
                />
                Terverifikasi LPNU
              </span>
            </div>

            {/* Desktop: judul lengkap proporsional */}
            <h1 className="font-display hidden text-balance font-bold leading-tight tracking-tight text-white md:block md:text-3xl lg:text-4xl">
              Temukan dan Dukung{" "}
              <span className="font-semibold text-emerald-100">
                Usaha Warga NU
              </span>{" "}
              di Seluruh Sidoarjo
            </h1>

            <p className="hidden max-w-xl text-sm leading-relaxed text-emerald-50/85 md:block">
              Direktori &amp; peta digital usaha warga Nahdliyin, pesantren, dan
              koperasi/BMT di {stats.totalDistricts} kecamatan ({stats.totalDesa}{" "}
              desa &amp; {stats.totalKelurahan} kelurahan) Sidoarjo.
            </p>

            <p className="text-[11px] leading-snug text-emerald-100/90 md:hidden">
              Direktori &amp; peta resmi usaha warga Nahdliyin se-Kabupaten Sidoarjo.
            </p>

            <HomeHeroSearch
              businesses={heroMapBusinesses}
              districts={PROTOTYPE_DISTRICTS}
            />

            {/* CTA Ramping Mobile */}
            <div className="grid grid-cols-2 gap-2 md:hidden">
              <Link
                href="/peta"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-[#064E3B] shadow-xs transition-colors active:bg-emerald-50"
              >
                <Compass className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                <span>Jelajahi Peta</span>
              </Link>
              <Link
                href="/dashboard/usaha/baru"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-[11px] font-semibold text-white transition-colors active:bg-white/20"
              >
                <PlusCircle className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                <span>Daftar Usaha</span>
              </Link>
            </div>

            {/* CTA & 3 Statistik Desktop */}
            <div className="hidden md:block">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/peta"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#064E3B] shadow-md transition-all hover:bg-emerald-50"
                >
                  <Compass
                    className="h-4 w-4 shrink-0 text-[#047857]"
                    aria-hidden="true"
                  />
                  <span>Jelajahi Peta</span>
                </Link>
                <Link
                  href="/dashboard/usaha/baru"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                >
                  <PlusCircle
                    className="h-4 w-4 shrink-0 text-emerald-200"
                    aria-hidden="true"
                  />
                  <span>Daftar Usaha</span>
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 tabular-nums">
                <div>
                  <p className="font-mono text-lg font-bold text-white">
                    {stats.totalBusinesses}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-100/80">
                    Usaha Terverifikasi
                  </p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-white">
                    {stats.totalDistricts}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-100/80">
                    Kecamatan
                  </p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-white">
                    {totalDesaKelurahan}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-100/80">
                    Desa &amp; Kel.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Preview Peta Sidoarjo (Mobile tanpa kotak gelap ganda) */}
          <div className="min-w-0 md:col-span-5">
            <div className="relative md:overflow-hidden md:rounded-2xl md:border md:border-white/15 md:bg-[#043628]/45 md:p-4 md:backdrop-blur-md">
              <div className="hidden md:mb-2 md:flex md:items-center md:justify-between md:gap-2">
                <p className="truncate text-sm font-semibold text-white">
                  Kabupaten Sidoarjo
                </p>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/30 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-50">
                  <CheckCircle2
                    className="h-3 w-3 text-emerald-200"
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
            </div>

            {/* Mobile: 1 baris statistik super tipis */}
            <p className="flex items-center justify-center gap-1.5 pt-2 text-[10px] font-medium text-emerald-100/85 tabular-nums md:hidden">
              <span>{stats.totalBusinesses} Usaha</span>
              <span aria-hidden="true">&bull;</span>
              <span>{stats.totalDistricts} Kecamatan</span>
              <span aria-hidden="true">&bull;</span>
              <span>{totalDesaKelurahan} Desa/Kel.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Pintasan Cepat Mobile: Statistik Wilayah & Jaringan NU */}
      <section className="grid grid-cols-2 gap-2 px-4 pt-3 md:hidden">
        <Link
          href="/statistik"
          className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors active:bg-slate-50"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#047857]">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[11px] font-bold text-[#0e211a]">
              Statistik Wilayah
            </span>
            <span className="block truncate text-[9.5px] text-slate-500">
              {stats.totalDistricts} kecamatan
            </span>
          </span>
        </Link>

        <Link
          href="/jaringan"
          className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors active:bg-slate-50"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#047857]">
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[11px] font-bold text-[#0e211a]">
              Jaringan &amp; Mitra
            </span>
            <span className="block truncate text-[9.5px] text-slate-500">
              Koperasi &amp; NU
            </span>
          </span>
        </Link>
      </section>

      {/* Kategori Usaha Pilihan: Mobile 1 kartu putih menyatu 4x2, Desktop 4 kolom lengkap */}
      <section className="space-y-2.5 px-4 py-3.5 md:mt-10 md:space-y-4 md:px-0 md:py-0">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[13.5px] font-bold leading-snug tracking-tight text-[#0e211a] md:text-2xl">
              Kategori Usaha Pilihan
            </h2>
            <Link
              href="/peta"
              className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/35 md:min-h-9 md:px-4 md:text-sm"
            >
              Semua
              <ArrowRight className="h-3 w-3 md:h-4 md:w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-1 hidden text-sm text-[#445b53] md:block">
            Jelajahi bidang usaha warga NU terverifikasi di Sidoarjo.
          </p>
        </div>

        {/* Mobile (< md): 1 kartu putih menyatu 4 kolom x 2 baris */}
        <div className="grid grid-cols-4 gap-x-1 gap-y-3 rounded-2xl border border-slate-200/85 bg-white px-2 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:hidden">
          {highlightedCategories.map((cat) => {
            const safeColor = /^#[0-9A-Fa-f]{6}$/.test(cat.marker_color)
              ? cat.marker_color
              : "#047857";
            const shortLabel = getMobileCategoryLabel(cat.slug, cat.name);
            return (
              <Link
                key={cat.id}
                href={`/peta?kategori=${encodeURIComponent(cat.slug)}`}
                className="flex flex-col items-center gap-1 rounded-xl px-1 py-1 text-center transition-colors active:bg-slate-50"
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${safeColor}14`,
                    color: safeColor,
                    boxShadow: `inset 0 0 0 1px ${safeColor}26`,
                  }}
                >
                  <CategoryIcon name={cat.icon_name} className="h-4 w-4" />
                </span>
                <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-[#0e211a]">
                  {shortLabel}
                </span>
                <span
                  className={
                    cat.businessCount > 0
                      ? "font-mono text-[9px] tabular-nums text-emerald-700"
                      : "text-[9px] text-slate-400"
                  }
                >
                  {cat.businessCount > 0 ? `${cat.businessCount} usaha` : "Tersedia"}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Desktop (md+): grid 4 kolom */}
        <div className="hidden gap-3.5 md:grid md:grid-cols-4">
          {highlightedCategories.map((cat) => {
            const safeColor = /^#[0-9A-Fa-f]{6}$/.test(cat.marker_color)
              ? cat.marker_color
              : "#047857";
            return (
              <Link
                key={cat.id}
                href={`/peta?kategori=${encodeURIComponent(cat.slug)}`}
                className="group block min-w-0"
              >
                <Card
                  className="h-full min-w-0 overflow-hidden rounded-xl border-slate-200 bg-white transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#047857]/40 group-hover:shadow-md"
                  style={{
                    borderTopColor: safeColor,
                    borderTopWidth: "3px",
                  }}
                >
                  <CardContent className="flex flex-col gap-2.5 p-4">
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
                      <p className="font-display line-clamp-2 text-sm font-bold leading-snug text-[#0e211a]">
                        {cat.name}
                      </p>
                      <span
                        className={
                          cat.businessCount > 0
                            ? "inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#064E3B]"
                            : "inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500"
                        }
                      >
                        {cat.businessCount > 0 ? (
                          <>
                            <span className="font-mono tabular-nums">
                              {cat.businessCount}
                            </span>
                            &nbsp;usaha
                          </>
                        ) : (
                          "Tersedia"
                        )}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <HomepageExploreSection
        businesses={heroMapBusinesses}
        isPrototypeMode={stats.isPrototypeMode}
      />

      {/* Alur Pendataan & Pemetaan Usaha */}
      <section
        id="alur"
        className="scroll-mt-24 space-y-2.5 px-4 py-3.5 md:mt-10 md:space-y-4 md:px-0 md:py-0"
      >
        <div>
          <h2 className="font-display text-[13.5px] font-bold leading-snug tracking-tight text-[#0e211a] md:text-2xl">
            Alur Pendataan &amp; Pemetaan Usaha
          </h2>
          <p className="mt-1 hidden text-sm text-[#445b53] md:block">
            Dirancang ringkas untuk pelaku UMKM di desktop maupun HP.
          </p>
        </div>

        {/* Mobile (< md): 1 kartu putih menyatu dengan divider halus */}
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:hidden">
          {workflowSteps.map((step) => (
            <div key={step.number} className="flex items-start gap-2.5 px-3 py-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50 font-mono text-[10px] font-bold text-[#064E3B] ring-1 ring-emerald-700/15">
                {step.number}
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 className="font-display text-[11.5px] font-semibold leading-snug text-[#0e211a]">
                  {step.title}
                </h3>
                <p className="line-clamp-2 text-[10.5px] leading-snug text-slate-500">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop (md+): 3 kartu sejajar */}
        <div className="hidden gap-5 md:grid md:grid-cols-3">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <Card
                key={step.title}
                className="overflow-hidden rounded-2xl border-slate-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#064E3B] text-white shadow-xs">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="inline-flex rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-600">
                    {step.number}
                  </span>
                </div>
                <CardContent className="space-y-1.5 p-4">
                  <h3 className="font-display text-base font-bold tracking-[-0.015em] text-[#0e211a]">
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
