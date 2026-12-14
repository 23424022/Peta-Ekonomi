import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  MapPin,
  MessageSquare,
  Network,
  PlusCircle,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Badge, NuAffiliationBadge } from "@/components/ui/badge";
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
    <div className="mx-auto w-full max-w-7xl px-3 pt-3 pb-4 sm:px-6 sm:pt-7 sm:pb-10">
      {showTrialBanner && (
        <div className="mb-3 sm:mb-4">
          <SimulationDataBanner
            simulationCount={
              stats.simulationCount > 0 ? stats.simulationCount : undefined
            }
          />
        </div>
      )}

      {/* Hero Section: Clean Liquid Glass dengan refraksi latar & peta Sidoarjo */}
      <section className="glass-surface relative w-full max-w-full rounded-2xl p-4 sm:rounded-3xl sm:p-9 lg:p-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
        />

        <div className="grid grid-cols-1 items-center gap-4 sm:gap-7 lg:grid-cols-12 lg:gap-9">
          <div className="min-w-0 space-y-3 sm:space-y-5 lg:col-span-7">
            <Badge
              tone="emerald"
              className="max-w-full whitespace-normal text-left leading-tight"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse"
              />
              Pusat Data, Pemetaan Potensi &amp; Ekosistem Ekonomi PCNU–LPNU Sidoarjo
            </Badge>
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[var(--color-ink)] sm:text-4xl lg:text-5xl lg:leading-[1.14]">
              Temukan dan Dukung{" "}
              <span className="bg-gradient-to-r from-[#134435] via-[#1f6e55] to-[#2e8568] bg-clip-text text-transparent">
                Usaha Warga NU
              </span>{" "}
              di Seluruh Sidoarjo
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-base lg:text-lg">
              Platform pendataan, pemetaan potensi wilayah, dan pengembangan
              ekosistem ekonomi warga Nahdliyin, pesantren, koperasi/BMT, dan
              badan otonom di {stats.totalDistricts} kecamatan ({stats.totalDesa}{" "}
              desa &amp; {stats.totalKelurahan} kelurahan) Kabupaten Sidoarjo.
            </p>

            <HomeHeroSearch
              businesses={heroMapBusinesses}
              districts={PROTOTYPE_DISTRICTS}
            />

            <div className="grid grid-cols-2 gap-2 pt-0.5 sm:flex sm:flex-row sm:items-center sm:gap-3 sm:pt-1">
              <Link
                href="/peta"
                className="glass-btn-primary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold text-white transition-all hover:brightness-105 sm:min-h-12 sm:w-auto sm:gap-2 sm:rounded-full sm:px-6 sm:text-base"
              >
                <Compass
                  className="h-3.5 w-3.5 shrink-0 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
                <span className="truncate">Jelajahi Peta</span>
              </Link>
              <Link
                href="/dashboard/usaha/baru"
                className="glass-btn-clear inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold text-[var(--color-ink)] transition-all hover:bg-white/80 sm:min-h-12 sm:w-auto sm:gap-2 sm:rounded-full sm:px-6 sm:text-base"
              >
                <PlusCircle
                  className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)] sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
                <span className="truncate">Daftar Usaha</span>
              </Link>
              <Link
                href="/statistik"
                className="glass-btn-clear inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold text-[var(--color-primary)] transition-all hover:bg-white/80 sm:min-h-12 sm:w-auto sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm"
              >
                <BarChart3 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="truncate">Statistik Wilayah</span>
              </Link>
              <Link
                href="/jaringan"
                className="glass-btn-clear inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold text-[var(--color-primary)] transition-all hover:bg-white/80 sm:min-h-12 sm:w-auto sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm"
              >
                <Network className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="truncate">Jaringan &amp; Kemitraan</span>
              </Link>
            </div>
          </div>

          {/* Kartu Pratinjau Peta Sidoarjo (Nested Liquid Glass Panel) */}
          <div className="min-w-0 lg:col-span-5">
            <div className="glass-panel relative overflow-hidden rounded-2xl p-3 sm:rounded-3xl sm:p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-[var(--color-secondary)] sm:text-xs">
                    Cakupan Wilayah Aktif
                  </p>
                  <p className="text-xs font-bold text-[var(--color-ink)] sm:text-base">
                    Kabupaten Sidoarjo
                  </p>
                </div>
                <Badge tone="emerald">
                  <CheckCircle2
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                    aria-hidden="true"
                  />
                  Terverifikasi LPNU
                </Badge>
              </div>

              <SidoarjoHeroVectorMap
                businesses={heroMapBusinesses}
                totalDistricts={stats.totalDistricts}
              />

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center sm:mt-3 sm:gap-2.5">
                <div className="rounded-xl border border-emerald-900/8 bg-white/90 p-2 shadow-2xs tabular-nums sm:rounded-2xl sm:p-2.5">
                  <p className="text-sm font-extrabold text-[var(--color-primary)] sm:text-lg">
                    {stats.totalBusinesses}
                  </p>
                  <p className="text-[10px] text-[var(--color-ink-muted)] sm:text-xs">
                    Usaha Terverifikasi
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-900/8 bg-white/90 p-2 shadow-2xs tabular-nums sm:rounded-2xl sm:p-2.5">
                  <p className="text-sm font-extrabold text-[var(--color-primary)] sm:text-lg">
                    {stats.totalDistricts}
                  </p>
                  <p className="text-[10px] text-[var(--color-ink-muted)] sm:text-xs">
                    Kecamatan
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-900/8 bg-white/90 p-2 shadow-2xs tabular-nums sm:rounded-2xl sm:p-2.5">
                  <p className="text-sm font-extrabold text-[var(--color-primary)] sm:text-lg">
                    {stats.totalDesa}
                  </p>
                  <p className="text-[10px] text-[var(--color-ink-muted)] sm:text-xs">
                    Desa (+{stats.totalKelurahan} Kel.)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Usaha Pilihan dengan Hitungan Dinamis */}
      <section className="mt-6 space-y-2.5 sm:mt-11 sm:space-y-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
              Kategori Usaha Pilihan
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] sm:text-sm">
              Jelajahi bidang usaha warga NU terverifikasi di Sidoarjo.
            </p>
          </div>
          <Link
            href="/peta"
            className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-white/80 sm:min-h-10 sm:px-4 sm:text-sm"
          >
            Semua
            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          {highlightedCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/peta?kategori=${encodeURIComponent(cat.slug)}`}
              className="group block min-w-0"
            >
              <Card className="h-full min-w-0 overflow-hidden rounded-xl transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_18px_36px_-14px_rgba(23,84,65,0.22)] sm:rounded-2xl">
                <CardContent className="flex items-center gap-2.5 p-2.5 sm:gap-3.5 sm:p-5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_14px_-4px_rgba(15,23,42,0.22)] transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11 sm:rounded-2xl"
                    style={{ backgroundColor: cat.marker_color }}
                  >
                    <CategoryIcon
                      name={cat.icon_name}
                      className="h-4 w-4 sm:h-5 sm:w-5"
                    />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-xs font-bold text-[var(--color-ink)] sm:text-sm">
                      {cat.name}
                    </p>
                    <p className="text-[11px] tabular-nums text-[var(--color-ink-muted)] sm:text-xs">
                      {cat.businessCount} usaha terverifikasi
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Rekomendasi Usaha Terverifikasi */}
      <section className="mt-6 space-y-2.5 sm:mt-11 sm:space-y-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
              Rekomendasi Usaha Terverifikasi
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] sm:text-sm">
              {stats.isPrototypeMode
                ? "Menampilkan direktori institusi dan unit usaha NU Kabupaten Sidoarjo sebelum koneksi Supabase diisi."
                : "Usaha warga NU yang telah diperiksa dan disetujui Admin LPNU."}
            </p>
          </div>
          <Link
            href="/peta"
            className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-white/80 sm:min-h-10 sm:px-4 sm:text-sm"
          >
            Lihat di Peta
            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {recommendedBusinesses.map((biz) => (
            <Link key={biz.id} href={`/usaha/${biz.id}`} className="group block min-w-0">
              <Card className="h-full min-w-0 overflow-hidden rounded-xl transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_-14px_rgba(23,84,65,0.24)] sm:rounded-2xl">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--color-soft-tint)]/60">
                  {biz.primary_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={biz.primary_photo_url}
                      alt={biz.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--color-secondary)]">
                      <Store className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/18 to-transparent"
                  />
                  <span className="glass-panel absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-[var(--color-primary)]">
                    <CategoryIcon
                      name={biz.category.icon_name}
                      className="h-3 w-3"
                    />
                    {biz.category.name}
                  </span>
                </div>

                <CardContent className="space-y-2 p-3.5 sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-bold text-[var(--color-ink)] sm:text-base">
                      {biz.name}
                    </h3>
                    <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    {biz.short_description}
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[11px] font-medium text-[var(--color-ink-muted)] sm:text-xs">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]"
                        aria-hidden="true"
                      />
                      {biz.village.name}, Kec. {biz.district.name}
                    </span>
                    <span className="shrink-0 font-semibold text-[var(--color-primary)]">
                      Detail &rarr;
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Alur Pendataan & Pemetaan Usaha */}
      <section
        id="alur"
        className="mt-6 scroll-mt-24 space-y-2.5 sm:mt-11 sm:space-y-5"
      >
        <div>
          <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
            Alur Pendataan &amp; Pemetaan Usaha
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] sm:text-sm">
            Dirancang ringkas untuk pelaku UMKM di desktop maupun HP.
          </p>
        </div>

        <div className="grid gap-2 md:grid-cols-3 md:gap-5">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="rounded-xl sm:rounded-2xl">
                <CardContent className="flex items-start gap-2.5 p-3 md:block md:space-y-3 md:p-6">
                  <div className="flex shrink-0 items-center justify-between md:w-full">
                    <span className="glass-panel inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--color-primary)] md:h-11 md:w-11 md:rounded-2xl">
                      <Icon
                        className="h-4 w-4 md:h-5 md:w-5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="hidden rounded-full border border-white/80 bg-white/45 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[var(--color-primary)] md:inline-flex">
                      {step.number}
                    </span>
                  </div>
                  <div className="space-y-0.5 md:space-y-1">
                    <h3 className="text-[13px] font-bold text-[var(--color-ink)] md:text-base">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] md:text-sm">
                      {step.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
