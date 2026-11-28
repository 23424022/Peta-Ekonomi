import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarHeart,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
  Tag,
  User,
} from "lucide-react";
import { BusinessGallery } from "@/components/business/BusinessGallery";
import { DetailMiniMapClient } from "@/components/business/DetailMiniMapClient";
import {
  Badge,
  BusinessStatusBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { getPublicBusinessDetail } from "@/lib/data/public-businesses";
import { formatWhatsappDisplay, normalizeWhatsappNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const business = await getPublicBusinessDetail(id);

  if (!business) {
    notFound();
  }

  const socialEntries = Object.entries(business.social_media_links ?? {}).filter(
    ([, url]) => Boolean(url && url.trim())
  );
  const hasOperationalHours = Boolean(business.operational_hours?.trim());
  const hasPriceRange = Boolean(business.price_range?.trim());
  const hasServedEvents =
    Array.isArray(business.served_events) && business.served_events.length > 0;

  const mapsDirectionHref =
    business.google_maps_url ||
    `https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`;

  const whatsappDisplay = formatWhatsappDisplay(business.whatsapp_number);
  const isDatabaseBusiness =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      business.id
    );
  const waDigits = normalizeWhatsappNumber(business.whatsapp_number).replace(
    /\D/g,
    ""
  );
  const whatsappHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Assalamu'alaikum, saya menemukan ${business.name} di Peta Perekonomian NU Sidoarjo dan ingin bertanya mengenai layanan Anda.`
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-3 pt-3 pb-10 sm:px-6 sm:pt-6 sm:pb-14">
      <div className="mb-3 sm:mb-5">
        <Link
          href="/peta"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-primary)] sm:min-h-11 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Peta Perekonomian NU Sidoarjo
        </Link>
      </div>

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
                </Badge>
                <NuAffiliationBadge affiliation={business.nu_affiliation} />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-2xl lg:text-3xl">
                  {business.name}
                </h1>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)] sm:text-sm">
                  <User className="h-4 w-4 text-[var(--color-secondary)]" aria-hidden="true" />
                  Pemilik: <strong className="text-[var(--color-ink)]">{business.owner_name}</strong>
                </p>
              </div>

              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
                {business.description}
              </p>

              <p className="rounded-xl border border-white/80 bg-[var(--color-soft-tint)]/75 px-3 py-2 text-[11px] text-[var(--color-ink-muted)]">
                Status afiliasi NU di atas merupakan pernyataan mandiri pemilik
                usaha. Verifikasi admin mencakup kelayakan informasi dan lokasi
                usaha.
              </p>

              {/* Informasi Opsional: Hanya tampil bila diisi pemilik */}
              {(hasOperationalHours || hasPriceRange || hasServedEvents || socialEntries.length > 0) && (
                <div className="space-y-3 border-t border-slate-200/75 pt-4">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                    Informasi Tambahan Usaha
                  </h2>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {hasOperationalHours && (
                      <div className="flex items-start gap-2.5 rounded-xl bg-white/75 p-3 border border-white/85">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            Jam Operasional
                          </p>
                          <p className="text-xs font-bold text-[var(--color-ink)]">
                            {business.operational_hours}
                          </p>
                        </div>
                      </div>
                    )}

                    {hasPriceRange && (
                      <div className="flex items-start gap-2.5 rounded-xl bg-white/75 p-3 border border-white/85">
                        <Tag
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            Kisaran Harga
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
                  <Link
                    href={`/dashboard/pesan?business=${encodeURIComponent(business.id)}`}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    Chat Pemilik Usaha
                  </Link>
                  {waDigits && (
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
                  {waDigits && (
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
                  <p className="rounded-xl border border-emerald-200/70 bg-[var(--color-soft-tint)]/80 px-3 py-2 text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                    Profil direktori awal PCNU/LPNU — chat internal di aplikasi
                    akan aktif setelah pengelola usaha menautkan akunnya.
                    Sementara ini silakan hubungi langsung via WhatsApp.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3 rounded-xl border border-white/85 bg-white/80 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                    Nomor Kontak WhatsApp
                  </p>
                  <p className="text-sm font-bold text-[var(--color-ink)]">
                    {whatsappDisplay}
                  </p>
                </div>
              </div>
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
                  <p className="text-[11px] font-mono text-[var(--color-ink-muted)]">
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
