import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarHeart,
  Clock,
  ExternalLink,
  Globe,
  Handshake,
  Layers,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ShieldCheck,
  Tag,
  User,
  Users,
} from "lucide-react";
import { BusinessGallery } from "@/components/business/BusinessGallery";
import { BusinessReportButton } from "@/components/business/BusinessReportButton";
import { DetailMiniMapClient } from "@/components/business/DetailMiniMapClient";
import {
  Badge,
  BusinessScaleBadge,
  BusinessStatusBadge,
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import {
  EMPLOYEE_COUNT_RANGE_LABELS,
  LEGAL_STATUS_LABELS,
  MANAGER_ROLE_LABELS,
  PARTNERSHIP_NEED_LABELS,
  TARGET_MARKET_LABELS,
} from "@/lib/data/lpnu-taxonomy";
import {
  getOptionalNavbarUser,
  getPublicBusinessDetail,
} from "@/lib/data/public-businesses";
import {
  formatIndonesianDate,
  formatWhatsappDisplay,
  normalizeWhatsappNumber,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [business, currentUser] = await Promise.all([
    getPublicBusinessDetail(id),
    getOptionalNavbarUser(),
  ]);

  if (!business) {
    notFound();
  }

  const chatTargetPath = `/dashboard/pesan?business=${encodeURIComponent(
    business.id
  )}`;
  const isAdminSession = currentUser?.role === "ADMIN";

  const socialEntries = Object.entries(business.social_media_links ?? {}).filter(
    ([, url]) => Boolean(url && url.trim())
  );
  const hasOperationalHours = Boolean(business.operational_hours?.trim());
  const hasPriceRange = Boolean(business.price_range?.trim());
  const priceRangeLabel = /(\d|rp\b|idr\b|gratis)/i.test(
    business.price_range ?? ""
  )
    ? "Kisaran Harga"
    : "Jenis Layanan";
  const hasServedEvents =
    Array.isArray(business.served_events) && business.served_events.length > 0;
  const hasLegalStatuses =
    Array.isArray(business.legal_statuses) && business.legal_statuses.length > 0;
  const hasPartnershipNeeds =
    Array.isArray(business.partnership_needs) &&
    business.partnership_needs.length > 0;

  const mapsDirectionHref =
    business.google_maps_url ||
    `https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`;

  const showWhatsappPublic = business.show_whatsapp_public !== false;
  const showEmployeePublic = business.show_employee_public !== false;

  const whatsappDisplay = showWhatsappPublic
    ? formatWhatsappDisplay(business.whatsapp_number)
    : "";
  const isDatabaseBusiness =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      business.id
    );
  const waDigits =
    showWhatsappPublic && business.whatsapp_number
      ? normalizeWhatsappNumber(business.whatsapp_number).replace(/\D/g, "")
      : "";
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Assalamu'alaikum, saya menemukan ${business.name} di Peta Perekonomian NU Sidoarjo dan ingin bertanya mengenai layanan Anda.`
      )}`
    : "";

  const hasExtendedActivityInfo = Boolean(
    business.products_summary ||
      business.production_capacity ||
      business.target_market ||
      (showEmployeePublic && business.employee_count_range) ||
      business.established_year ||
      hasLegalStatuses ||
      hasPartnershipNeeds ||
      business.partnership_note
  );

  return (
    <div className="mx-auto max-w-6xl px-3 pt-3 pb-10 sm:px-6 sm:pt-6 sm:pb-14">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
        <Link
          href="/peta"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-primary)] sm:min-h-11 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Peta Perekonomian NU Sidoarjo
        </Link>

        {isDatabaseBusiness && (
          <BusinessReportButton
            businessId={business.id}
            businessName={business.name}
          />
        )}
      </div>

      {business.is_simulation && (
        <div className="mb-4">
          <SimulationDataBanner />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        {/* Kolom Kiri: Galeri Foto & Informasi Utama */}
        <div className="space-y-4 lg:col-span-7">
          <BusinessGallery
            businessName={business.name}
            photos={business.photos}
          />

          <Card className="rounded-2xl">
            <CardContent className="space-y-4 p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <BusinessStatusBadge status={business.status} />
                <Badge tone="neutral">
                  <CategoryIcon
                    name={business.category.icon_name}
                    className="h-3 w-3"
                  />
                  {business.category.name}
                  {business.subcategory ? ` • ${business.subcategory}` : ""}
                </Badge>
                <NuAffiliationBadge affiliation={business.nu_affiliation} />
                {business.business_scale && (
                  <BusinessScaleBadge scale={business.business_scale} />
                )}
                {business.institutional_affiliation && (
                  <InstitutionalAffiliationBadge
                    affiliation={business.institutional_affiliation}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-2xl lg:text-3xl">
                  {business.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[var(--color-ink-muted)] sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <User
                      className="h-4 w-4 text-[var(--color-secondary)]"
                      aria-hidden="true"
                    />
                    Penanggung jawab:{" "}
                    <strong className="text-[var(--color-ink)]">
                      {business.owner_name}
                    </strong>
                    {business.manager_role && (
                      <span className="text-xs text-[var(--color-ink-muted)]">
                        ({MANAGER_ROLE_LABELS[business.manager_role]})
                      </span>
                    )}
                  </span>

                  {business.institution_name && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2
                        className="h-4 w-4 text-[var(--color-secondary)]"
                        aria-hidden="true"
                      />
                      Induk: <strong>{business.institution_name}</strong>
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
                {business.description}
              </p>

              <p className="rounded-xl border border-white/80 bg-[var(--color-soft-tint)]/75 px-3 py-2 text-xs text-[var(--color-ink-muted)]">
                Status afiliasi dan skala usaha merupakan klasifikasi terstruktur
                pendataan ekonomi NU Sidoarjo.
                {business.verified_at
                  ? ` Terverifikasi pada ${formatIndonesianDate(business.verified_at)}.`
                  : ""}
                {business.last_data_confirmed_at
                  ? ` Dikonfirmasi akurat: ${formatIndonesianDate(
                      business.last_data_confirmed_at
                    )}.`
                  : ""}
              </p>

              {/* Profil Ekonomi, Kegiatan Usaha, Legalitas & Kemitraan */}
              {hasExtendedActivityInfo && (
                <div className="space-y-3 border-t border-slate-200/75 pt-4">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                    Klasifikasi Ekonomi, Legalitas &amp; Kemitraan
                  </h2>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {business.products_summary && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3 sm:col-span-2">
                        <Package
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Produk / Jasa Utama
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {business.products_summary}
                          </p>
                        </div>
                      </div>
                    )}

                    {business.production_capacity && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Layers
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Kapasitas / Skala Produksi
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {business.production_capacity}
                          </p>
                        </div>
                      </div>
                    )}

                    {business.target_market && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Briefcase
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Jangkauan Pasar
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {TARGET_MARKET_LABELS[business.target_market]}
                          </p>
                        </div>
                      </div>
                    )}

                    {showEmployeePublic && business.employee_count_range && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Users
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Tenaga Kerja
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {EMPLOYEE_COUNT_RANGE_LABELS[business.employee_count_range]}
                          </p>
                        </div>
                      </div>
                    )}

                    {business.established_year && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Tahun Mulai Beroperasi
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            Sejak {business.established_year}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {business.scale_basis && (
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      Dasar klasifikasi skala: {business.scale_basis}
                    </p>
                  )}

                  {hasLegalStatuses && (
                    <div className="space-y-1.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                        <ShieldCheck
                          className="h-4 w-4 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        Status Pemenuhan Legalitas (Dokumen Privat Disembunyikan)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {business.legal_statuses?.map((ls) => (
                          <Badge key={ls} tone="approved">
                            {LEGAL_STATUS_LABELS[ls] ?? ls}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {(hasPartnershipNeeds || business.partnership_note) && (
                    <div className="space-y-2 rounded-xl border border-emerald-200/70 bg-[var(--color-soft-tint)]/55 p-3">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                        <Handshake
                          className="h-4 w-4 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        Kebutuhan &amp; Peluang Kemitraan
                      </p>
                      {hasPartnershipNeeds && (
                        <div className="flex flex-wrap gap-1.5">
                          {business.partnership_needs?.map((pn) => (
                            <Badge key={pn} tone="emerald">
                              {PARTNERSHIP_NEED_LABELS[pn] ?? pn}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {business.partnership_note && (
                        <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                          {business.partnership_note}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Informasi Opsional: Hanya tampil bila diisi pemilik */}
              {(hasOperationalHours ||
                hasPriceRange ||
                hasServedEvents ||
                socialEntries.length > 0) && (
                <div className="space-y-3 border-t border-slate-200/75 pt-4">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                    Informasi Operasional &amp; Kanal Usaha
                  </h2>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {hasOperationalHours && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            Jam Operasional
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {business.operational_hours}
                          </p>
                        </div>
                      </div>
                    )}

                    {hasPriceRange && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/85 bg-white/75 p-3">
                        <Tag
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                            {priceRangeLabel}
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {business.price_range}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {hasServedEvents && (
                    <div className="space-y-1.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                        <CalendarHeart
                          className="h-4 w-4 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        Melayani Acara NU
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {business.served_events.map((eventName) => (
                          <Badge key={eventName} tone="emerald">
                            {eventName}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {socialEntries.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                        <Globe
                          className="h-4 w-4 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        Tautan Media Sosial
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {socialEntries.map(([platform, url]) => (
                          <a
                            key={platform}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/85 px-3 py-1.5 text-xs font-semibold capitalize text-[var(--color-primary)] hover:bg-[var(--color-soft-tint)]"
                          >
                            {platform}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Kolom Kanan: Kontak, Chat Internal, & Lokasi Peta */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="rounded-2xl">
            <CardContent className="space-y-4 p-4 sm:p-6">
              <h2 className="text-sm font-bold text-[var(--color-ink)] sm:text-base">
                Hubungi Pemilik Usaha
              </h2>

              {isDatabaseBusiness ? (
                <div className="space-y-2.5">
                  {isAdminSession ? (
                    <>
                      <a
                        href={`/auth/google?next=${encodeURIComponent(
                          chatTargetPath
                        )}`}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        Chat Pakai Gmail Pribadi
                      </a>
                      <div className="space-y-1 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs leading-relaxed text-amber-900">
                        <p>
                          Anda sedang masuk sebagai Admin PCNU. Chat pemilik
                          usaha menggunakan akun pribadi Anda (bukan akun PCNU).
                        </p>
                        <Link
                          href={`/login?info=chat_akun_pribadi&next=${encodeURIComponent(
                            chatTargetPath
                          )}`}
                          className="inline-flex items-center font-semibold text-[var(--color-primary)] underline-offset-2 hover:underline"
                        >
                          Atau masuk dengan email pribadi &rarr;
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        href={chatTargetPath}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        Chat Pemilik Usaha
                      </Link>
                      {!currentUser && (
                        <p className="text-center text-[11px] leading-snug text-[var(--color-ink-muted)]">
                          Masuk pakai Gmail / akun pribadi Anda untuk mulai chat
                          (tanpa akun PCNU).
                        </p>
                      )}
                    </>
                  )}
                  {showWhatsappPublic && waDigits && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white/85 px-4 py-2 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-soft-tint)] sm:text-sm"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Hubungi via WhatsApp
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {showWhatsappPublic && waDigits && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Hubungi via WhatsApp
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <p className="rounded-xl border border-emerald-200/70 bg-[var(--color-soft-tint)]/80 px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    Profil direktori awal PCNU/LPNU — chat internal di aplikasi
                    akan aktif setelah pengelola usaha menautkan akunnya.
                  </p>
                </div>
              )}

              {showWhatsappPublic && whatsappDisplay ? (
                <div className="flex items-center gap-3 rounded-xl border border-white/85 bg-white/80 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                      Nomor Kontak WhatsApp
                    </p>
                    <p className="text-sm font-bold text-[var(--color-ink)]">
                      {whatsappDisplay}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3 text-xs text-[var(--color-ink-muted)]">
                  Pemilik usaha memilih tidak menampilkan nomor WhatsApp secara
                  terbuka. Silakan gunakan tombol <strong>Chat Pemilik Usaha</strong>{" "}
                  di atas untuk terhubung dengan aman.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardContent className="space-y-3.5 p-4 sm:p-6">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <h2 className="text-sm font-bold text-[var(--color-ink)] sm:text-base">
                    Alamat &amp; Titik Lokasi
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
                    {business.address_street},{" "}
                    {business.village.type === "KELURAHAN"
                      ? `Kel. ${business.village.name}`
                      : `Desa ${business.village.name}`}
                    , Kec. {business.district.name}, {business.regency}
                  </p>
                  <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                    Koordinat: {business.latitude.toFixed(6)},{" "}
                    {business.longitude.toFixed(6)}
                  </p>
                </div>
              </div>

              <DetailMiniMapClient
                latitude={business.latitude}
                longitude={business.longitude}
                markerColor={business.category.marker_color}
                iconName={business.category.icon_name}
              />

              <a
                href={mapsDirectionHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-soft-tint)] sm:text-sm"
              >
                Buka Petunjuk Arah di Google Maps
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
