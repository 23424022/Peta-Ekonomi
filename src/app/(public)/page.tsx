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

        <div className="grid grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 space-y-3.5 sm:space-y-5 lg:col-span-7">
            <Badge
              tone="gold"
              className="max-w-full whitespace-normal text-left leading-tight"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-accent)]"
              />
              PCNU &amp; LPNU Kabupaten Sidoarjo
            </Badge>
            <h1 className="font-display text-balance text-[1.75rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-ink)] sm:text-4xl lg:text-[2.625rem] lg:leading-[1.12]">
              Temukan dan Dukung{" "}
              <span className="text-[var(--color-primary)]">
                Usaha Warga NU
              </span>{" "}
              di Seluruh Sidoarjo
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
              Platform pendataan, pemetaan potensi wilayah, dan pengembangan
              ekosistem ekonomi warga Nahdliyin, pesantren, koperasi/BMT, dan
              badan otonom di {stats.totalDistricts} kecamatan ({stats.totalDesa}{" "}
              desa &amp; {stats.totalKelurahan} kelurahan) Kabupaten Sidoarjo.
            </p>

            <HomeHeroSearch
              businesses={heroMapBusinesses}
              districts={PROTOTYPE_DISTRICTS}
            />

            <div className="space-y-2.5 pt-0.5 sm:pt-1">
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-row sm:items-center sm:gap-3">
                <Link
                  href="/peta"
                  className="glass-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-all hover:brightness-105 sm:h-12 sm:w-auto sm:rounded-full sm:px-6 sm:text-[15px]"
                >
                  <Compass
                    className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                  <span className="truncate">Jelajahi Peta Usaha</span>
                </Link>
                <Link
                  href="/dashboard/usaha/baru"
                  className="glass-btn-clear inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[var(--color-ink)] transition-all hover:border-[var(--color-primary)]/30 hover:bg-white sm:h-12 sm:w-auto sm:rounded-full sm:px-6 sm:text-[15px]"
                >
                  <PlusCircle
                    className="h-4 w-4 shrink-0 text-[var(--color-primary)] sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                  <span className="truncate">Daftar Usaha</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold text-[var(--color-primary)]">
                <Link
                  href="/statistik"
                  className="inline-flex items-center gap-1.5 rounded-lg py-1 transition-colors hover:text-[var(--color-primary-hover)] hover:underline underline-offset-4"
                >
                  <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Statistik Wilayah</span>
                </Link>
                <span aria-hidden="true" className="text-emerald-950/20">
                  &bull;
                </span>
                <Link
                  href="/jaringan"
                  className="inline-flex items-center gap-1.5 rounded-lg py-1 transition-colors hover:text-[var(--color-primary-hover)] hover:underline underline-offset-4"
                >
                  <Network className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Jaringan &amp; Kemitraan</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Kartu Pratinjau Peta Sidoarjo (Nested Liquid Glass Panel) */}
          <div className="min-w-0 lg:col-span-5">
            <div className="glass-panel relative overflow-hidden rounded-2xl p-3 sm:rounded-3xl sm:p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--color-secondary)]">
                    Cakupan Wilayah Aktif
                  </p>
                  <p className="font-display text-base font-semibold tracking-[-0.015em] text-[var(--color-ink)]">
                    Kabupaten Sidoarjo
                  </p>
                </div>
                <Badge tone="emerald">
                  <CheckCircle2
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  Terverifikasi LPNU
                </Badge>
              </div>

              <SidoarjoHeroVectorMap
                businesses={heroMapBusinesses}
                totalDistricts={stats.totalDistricts}
              />

              <div className="mt-2.5 grid grid-cols-3 divide-x divide-emerald-950/[0.08] overflow-hidden rounded-xl border border-emerald-950/[0.08] bg-white/95 text-center shadow-2xs tabular-nums sm:mt-3 sm:rounded-2xl">
                <div className="p-2.5 sm:p-3">
                  <p className="font-display text-xl font-bold text-[var(--color-primary)] sm:text-[22px]">
                    {stats.totalBusinesses}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                    Terverifikasi
                  </p>
                </div>
                <div className="p-2.5 sm:p-3">
                  <p className="font-display text-xl font-bold text-[var(--color-primary)] sm:text-[22px]">
                    {stats.totalDistricts}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                    Kecamatan
                  </p>
                </div>
                <div className="p-2.5 sm:p-3">
                  <p className="font-display text-xl font-bold text-[var(--color-primary)] sm:text-[22px]">
                    {stats.totalDesa}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                    Desa (+{stats.totalKelurahan} Kel.)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Usaha Pilihan dengan Hitungan Dinamis */}
      <section className="mt-7 space-y-3 sm:mt-12 sm:space-y-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-[var(--color-ink)] sm:text-2xl">
              Kategori Usaha Pilihan
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Jelajahi bidang usaha warga NU terverifikasi di Sidoarjo.
            </p>
          </div>
          <Link
            href="/peta"
            className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/30 hover:bg-white sm:min-h-10 sm:px-4 sm:text-sm"
          >
            Semua
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {highlightedCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/peta?kategori=${encodeURIComponent(cat.slug)}`}
              className="group block min-w-0"
            >
              <Card className="h-full min-w-0 overflow-hidden rounded-xl transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--color-primary)]/25 group-hover:shadow-[0_16px_32px_-14px_rgba(14,70,53,0.18)] sm:rounded-2xl">
                <CardContent className="flex items-center gap-3 p-3 sm:gap-3.5 sm:p-5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_6px_14px_-4px_rgba(11,51,39,0.24)] transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11 sm:rounded-2xl"
                    style={{ backgroundColor: cat.marker_color }}
                  >
                    <CategoryIcon
                      name={cat.icon_name}
                      className="h-4 w-4 sm:h-5 sm:w-5"
                    />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display line-clamp-2 text-sm font-semibold leading-snug tracking-[-0.01em] text-[var(--color-ink)]">
                      {cat.name}
                    </p>
                    <p className="text-xs tabular-nums text-[var(--color-ink-muted)]">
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
      <section className="mt-7 space-y-3 sm:mt-12 sm:space-y-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-[var(--color-ink)] sm:text-2xl">
              Rekomendasi Usaha Terverifikasi
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              {stats.isPrototypeMode
                ? "Menampilkan direktori institusi dan unit usaha NU Kabupaten Sidoarjo sebelum koneksi Supabase diisi."
                : "Usaha warga NU yang telah diperiksa dan disetujui Admin LPNU."}
            </p>
          </div>
          <Link
            href="/peta"
            className="glass-btn-clear inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)]/30 hover:bg-white sm:min-h-10 sm:px-4 sm:text-sm"
          >
            Lihat di Peta
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
          {recommendedBusinesses.map((biz) => (
            <Link key={biz.id} href={`/usaha/${biz.id}`} className="group block min-w-0">
              <Card className="h-full min-w-0 overflow-hidden rounded-xl transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--color-primary)]/25 group-hover:shadow-[0_18px_36px_-14px_rgba(14,70,53,0.2)] sm:rounded-2xl">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--color-soft-tint)]/70 sm:aspect-[16/10]">
                  {biz.primary_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={biz.primary_photo_url}
                      alt={biz.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="flex h-full items-center justify-center"
                      style={{
                        background: /^#[0-9A-Fa-f]{6}$/.test(biz.category.marker_color)
                          ? `linear-gradient(135deg, ${biz.category.marker_color}1f 0%, ${biz.category.marker_color}42 100%)`
                          : "linear-gradient(135deg, #e8f3ed 0%, #cfe6da 100%)",
                      }}
                    >
                      <span
                        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 shadow-[0_8px_20px_-8px_rgba(11,51,39,0.3)]"
                        style={{
                          color: /^#[0-9A-Fa-f]{6}$/.test(biz.category.marker_color)
                            ? biz.category.marker_color
                            : "#145c46",
                        }}
                      >
                        <CategoryIcon
                          name={biz.category.icon_name}
                          className="h-7 w-7"
                        />
                      </span>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/18 to-transparent"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-950/10 bg-white/94 px-2.5 py-1 text-xs font-semibold text-[var(--color-primary)] shadow-xs backdrop-blur-md">
                    <CategoryIcon
                      name={biz.category.icon_name}
                      className="h-3.5 w-3.5"
                    />
                    {biz.category.name}
                  </span>
                </div>

                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display line-clamp-1 text-[15px] font-semibold tracking-[-0.015em] text-[var(--color-ink)] sm:text-base">
                      {biz.name}
                    </h3>
                    <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                  </div>
                  <p className="line-clamp-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {biz.short_description}
                  </p>
                  <div className="flex items-center justify-between border-t border-emerald-950/[0.06] pt-2.5 text-xs font-medium text-[var(--color-ink-muted)]">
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
        className="mt-7 scroll-mt-24 space-y-3 sm:mt-12 sm:space-y-5"
      >
        <div>
          <h2 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-[var(--color-ink)] sm:text-2xl">
            Alur Pendataan &amp; Pemetaan Usaha
          </h2>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Dirancang ringkas untuk pelaku UMKM di desktop maupun HP.
          </p>
        </div>

        <div className="grid gap-2.5 md:grid-cols-3 md:gap-5">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="rounded-xl sm:rounded-2xl">
                <CardContent className="flex items-start gap-3 p-4 md:block md:space-y-3 md:p-6">
                  <div className="flex shrink-0 items-center justify-between md:w-full">
                    <span className="glass-panel inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--color-primary)] md:h-11 md:w-11 md:rounded-2xl">
                      <Icon
                        className="h-4 w-4 md:h-5 md:w-5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="hidden rounded-full border border-[#d4a84f]/35 bg-[var(--color-accent-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#8a6521] md:inline-flex">
                      {step.number}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 md:block">
                      <span className="font-mono text-xs font-semibold text-[var(--color-accent)] md:hidden">
                        {step.number}
                      </span>
                      <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[var(--color-ink)] sm:text-base">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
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
