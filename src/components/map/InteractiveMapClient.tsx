"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronUp,
  Filter,
  LocateFixed,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import { MapSearchAutocomplete } from "@/components/map/MapSearchAutocomplete";
import type {
  MapBounds,
  MapFocusTarget,
} from "@/components/map/SidoarjoLeafletMap";
import {
  Badge,
  BusinessScaleBadge,
  InstitutionalAffiliationBadge,
  NuAffiliationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Select } from "@/components/ui/input";
import { SearchableVillageCombobox } from "@/components/ui/SearchableVillageCombobox";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import { MapShellSkeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  BUSINESS_SCALE_OPTIONS,
  INSTITUTIONAL_AFFILIATION_OPTIONS,
} from "@/lib/data/lpnu-taxonomy";
import { PROTOTYPE_VILLAGES } from "@/lib/data/prototype-businesses";
import { SIDOARJO_CENTER } from "@/lib/sidoarjo-regions";
import { cn } from "@/lib/utils";
import type {
  Category,
  District,
  PublicBusinessMapItem,
  Village,
} from "@/types/database";

const SidoarjoLeafletMap = dynamic(
  () =>
    import("@/components/map/SidoarjoLeafletMap").then(
      (mod) => mod.SidoarjoLeafletMap
    ),
  {
    ssr: false,
    loading: () => <MapShellSkeleton />,
  }
);

interface InteractiveMapClientProps {
  districts: District[];
  categories: Category[];
  initialBusinesses: PublicBusinessMapItem[];
  isPrototypeMode: boolean;
  hasSimulationData?: boolean;
  simulationCount?: number;
}

export function InteractiveMapClient({
  districts,
  categories,
  initialBusinesses,
  isPrototypeMode,
  hasSimulationData = false,
  simulationCount = 0,
}: InteractiveMapClientProps) {
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const initialKecamatanParam = searchParams.get("kecamatan") ?? "";
  const initialKategoriParam = searchParams.get("kategori") ?? "";
  const initialFokusParam = searchParams.get("fokus") ?? "";
  const initialQueryParam = searchParams.get("q") ?? "";

  const matchedInitialDistrict = React.useMemo(
    () =>
      districts.find(
        (d) =>
          d.name.toLowerCase() === initialKecamatanParam.toLowerCase() ||
          d.id === initialKecamatanParam
      ) ?? null,
    [districts, initialKecamatanParam]
  );

  const matchedInitialCategory = React.useMemo(
    () =>
      categories.find(
        (c) =>
          c.slug.toLowerCase() === initialKategoriParam.toLowerCase() ||
          c.id === initialKategoriParam
      ) ?? null,
    [categories, initialKategoriParam]
  );

  const matchedInitialBusiness = React.useMemo(
    () =>
      initialFokusParam
        ? initialBusinesses.find((b) => b.id === initialFokusParam) ?? null
        : null,
    [initialBusinesses, initialFokusParam]
  );

  const [drawerOpen, setDrawerOpen] = React.useState(true);
  const [sheetExpanded, setSheetExpanded] = React.useState(false);
  const touchStartYRef = React.useRef<number | null>(null);
  const touchDraggedRef = React.useRef(false);
  const [sheetDragY, setSheetDragY] = React.useState(0);

  const handleSheetTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    touchDraggedRef.current = false;
    setSheetDragY(0);
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (touchStartYRef.current === null) return;
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = currentY - touchStartYRef.current;
    if (Math.abs(deltaY) > 6) {
      touchDraggedRef.current = true;
    }
    const clamped = sheetExpanded
      ? Math.max(-16, Math.min(96, deltaY))
      : Math.max(-64, Math.min(16, deltaY));
    setSheetDragY(clamped);
  };

  const handleSheetTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = endY - touchStartYRef.current;
    if (!sheetExpanded && deltaY < -28) {
      setSheetExpanded(true);
    } else if (sheetExpanded && deltaY > 28) {
      setSheetExpanded(false);
    }
    touchStartYRef.current = null;
    setSheetDragY(0);
  };

  const [searchInput, setSearchInput] = React.useState(initialQueryParam);
  const [debouncedSearch, setDebouncedSearch] = React.useState(
    initialQueryParam.trim()
  );
  const [selectedCategoryId, setSelectedCategoryId] = React.useState(
    matchedInitialCategory?.id ?? ""
  );
  const [selectedDistrictId, setSelectedDistrictId] = React.useState(
    matchedInitialDistrict?.id ?? ""
  );
  const [selectedVillageId, setSelectedVillageId] = React.useState("");
  const [selectedScale, setSelectedScale] = React.useState("");
  const [selectedAffiliation, setSelectedAffiliation] = React.useState("");

  const [villages, setVillages] = React.useState<Village[]>([]);
  const [loadingVillages, setLoadingVillages] = React.useState(false);

  const [businesses, setBusinesses] =
    React.useState<PublicBusinessMapItem[]>(initialBusinesses);
  const [selectedBusinessId, setSelectedBusinessId] = React.useState<
    string | null
  >(matchedInitialBusiness?.id ?? null);
  const [mapBounds, setMapBounds] = React.useState<MapBounds | null>(null);

  const [focusTarget, setFocusTarget] = React.useState<MapFocusTarget>({
    lat: matchedInitialBusiness
      ? matchedInitialBusiness.latitude
      : matchedInitialDistrict
      ? matchedInitialDistrict.center_lat
      : SIDOARJO_CENTER[0],
    lng: matchedInitialBusiness
      ? matchedInitialBusiness.longitude
      : matchedInitialDistrict
      ? matchedInitialDistrict.center_lng
      : SIDOARJO_CENTER[1],
    zoom: matchedInitialBusiness ? 16 : matchedInitialDistrict ? 13 : 11,
    nonce: 0,
  });

  // Debounce pencarian nama usaha (300ms)
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Muat desa/kelurahan saat kecamatan dipilih
  React.useEffect(() => {
    if (!selectedDistrictId) {
      setVillages([]);
      setSelectedVillageId("");
      return;
    }

    if (isPrototypeMode || selectedDistrictId.startsWith("dist-")) {
      setVillages(
        PROTOTYPE_VILLAGES.filter((v) => v.district_id === selectedDistrictId)
      );
      setSelectedVillageId("");
      return;
    }

    const controller = new AbortController();
    setLoadingVillages(true);

    fetch(`/api/master/regions?district_id=${encodeURIComponent(selectedDistrictId)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.villages)) {
          setVillages(json.data.villages);
        }
      })
      .catch(() => {
        // Diabaikan bila permintaan dibatalkan
      })
      .finally(() => setLoadingVillages(false));

    setSelectedVillageId("");
    return () => controller.abort();
  }, [selectedDistrictId, isPrototypeMode]);

  // Sinkronkan filter ke API /api/businesses/public bila Supabase aktif
  React.useEffect(() => {
    if (isPrototypeMode) {
      const q = debouncedSearch.toLowerCase();
      const filtered = initialBusinesses.filter((b) => {
        const matchQ =
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.district.name.toLowerCase().includes(q) ||
          b.village.name.toLowerCase().includes(q);
        const matchCat =
          !selectedCategoryId || b.category.id === selectedCategoryId;
        const matchDist =
          !selectedDistrictId || b.district.id === selectedDistrictId;
        const matchVil =
          !selectedVillageId || b.village.id === selectedVillageId;
        const matchScale =
          !selectedScale || b.business_scale === selectedScale;
        const matchAff =
          !selectedAffiliation ||
          b.institutional_affiliation === selectedAffiliation;
        return matchQ && matchCat && matchDist && matchVil && matchScale && matchAff;
      });
      setBusinesses(filtered);
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (selectedCategoryId) params.set("category_id", selectedCategoryId);
    if (selectedDistrictId) params.set("district_id", selectedDistrictId);
    if (selectedVillageId) params.set("village_id", selectedVillageId);
    if (selectedScale) params.set("business_scale", selectedScale);
    if (selectedAffiliation) {
      params.set("institutional_affiliation", selectedAffiliation);
    }
    params.set("limit", "200");

    fetch(`/api/businesses/public?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          const nextItems = json.data as PublicBusinessMapItem[];
          setBusinesses(nextItems);
          setSelectedBusinessId((prev) =>
            prev && !nextItems.some((b) => b.id === prev) ? null : prev
          );
        }
      })
      .catch(() => {
        // Abaikan pembatalan permintaan
      });

    return () => controller.abort();
  }, [
    isPrototypeMode,
    initialBusinesses,
    debouncedSearch,
    selectedCategoryId,
    selectedDistrictId,
    selectedVillageId,
    selectedScale,
    selectedAffiliation,
  ]);

  // Daftar usaha yang sinkron dengan bounding box area peta yang sedang dilihat
  const visibleBusinesses = React.useMemo(() => {
    if (!mapBounds) return businesses;
    return businesses.filter(
      (b) =>
        b.latitude >= mapBounds.minLat &&
        b.latitude <= mapBounds.maxLat &&
        b.longitude >= mapBounds.minLng &&
        b.longitude <= mapBounds.maxLng
    );
  }, [businesses, mapBounds]);

  const selectedDistrictObj = React.useMemo(
    () => districts.find((d) => d.id === selectedDistrictId) ?? null,
    [districts, selectedDistrictId]
  );

  const handleDistrictChange = (districtId: string) => {
    setSelectedDistrictId(districtId);
    if (!districtId) {
      setFocusTarget((prev) => ({
        lat: SIDOARJO_CENTER[0],
        lng: SIDOARJO_CENTER[1],
        zoom: 11,
        nonce: prev.nonce + 1,
      }));
      return;
    }
    const found = districts.find((d) => d.id === districtId);
    if (found) {
      setFocusTarget((prev) => ({
        lat: found.center_lat,
        lng: found.center_lng,
        zoom: 13,
        nonce: prev.nonce + 1,
      }));
    }
  };

  const handleVillageChange = (villageId: string) => {
    setSelectedVillageId(villageId);
    if (!villageId) return;
    const matched =
      businesses.find((b) => b.village?.id === villageId) ??
      initialBusinesses.find((b) => b.village?.id === villageId);
    if (matched) {
      setFocusTarget((prev) => ({
        lat: matched.latitude,
        lng: matched.longitude,
        zoom: 15,
        nonce: prev.nonce + 1,
      }));
    }
  };

  const handleFocusBusiness = React.useCallback(
    (biz: PublicBusinessMapItem) => {
      setSelectedBusinessId(biz.id);
      setFocusTarget((prev) => ({
        lat: biz.latitude,
        lng: biz.longitude,
        zoom: 16,
        nonce: prev.nonce + 1,
      }));
    },
    []
  );

  const handleSelectAutocompleteBusiness = React.useCallback(
    (biz: PublicBusinessMapItem) => {
      setSelectedCategoryId("");
      setSelectedDistrictId("");
      setSelectedVillageId("");
      setSearchInput(biz.name);
      setDebouncedSearch(biz.name);
      setSelectedBusinessId(biz.id);
      setSheetExpanded(false);
      setFocusTarget((prev) => ({
        lat: biz.latitude,
        lng: biz.longitude,
        zoom: 16,
        nonce: prev.nonce + 1,
      }));
    },
    []
  );

  const handleReset = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategoryId("");
    setSelectedDistrictId("");
    setSelectedVillageId("");
    setSelectedScale("");
    setSelectedAffiliation("");
    setSelectedBusinessId(null);
    setFocusTarget((prev) => ({
      lat: SIDOARJO_CENTER[0],
      lng: SIDOARJO_CENTER[1],
      zoom: 11,
      nonce: prev.nonce + 1,
    }));
    showToast({
      title: "Filter direset",
      description: "Peta menampilkan seluruh usaha terverifikasi di Sidoarjo.",
      variant: "info",
    });
  };

  const handleCenterSidoarjo = () => {
    setFocusTarget((prev) => ({
      lat: SIDOARJO_CENTER[0],
      lng: SIDOARJO_CENTER[1],
      zoom: 12,
      nonce: prev.nonce + 1,
    }));
  };

  const renderBusinessCards = (compact = false) => {
    if (visibleBusinesses.length === 0) {
      return (
        <div className="rounded-2xl border border-white/80 bg-white/75 p-5 text-center">
          <Store
            className="mx-auto mb-2 h-6 w-6 text-[var(--color-secondary)]"
            aria-hidden="true"
          />
          <p className="text-xs font-bold text-[var(--color-ink)]">
            Tidak ada usaha pada area peta ini
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            Geser peta, perkecil zoom, atau reset filter untuk melihat usaha
            lainnya di Kabupaten Sidoarjo.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {visibleBusinesses.map((biz) => {
          const active = selectedBusinessId === biz.id;
          return (
            <div
              key={biz.id}
              className={cn(
                "rounded-2xl border p-2.5 transition-all duration-150",
                active
                  ? "border-[var(--color-primary)] bg-[var(--color-soft-tint)]/95 shadow-sm"
                  : "border-white/90 bg-white/85 hover:-translate-y-0.5 hover:bg-white hover:shadow-sm"
              )}
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => {
                    handleFocusBusiness(biz);
                    if (compact) setSheetExpanded(false);
                  }}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                >
                  {biz.primary_photo_url ? (
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--color-soft-tint)] ring-1 ring-black/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={biz.primary_photo_url}
                        alt={biz.name}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className="absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center rounded-md text-white shadow-xs"
                        style={{
                          backgroundColor:
                            biz.category?.marker_color ?? "#1F6E55",
                        }}
                      >
                        <CategoryIcon
                          name={biz.category?.icon_name ?? "store"}
                          className="h-2.5 w-2.5"
                        />
                      </span>
                    </div>
                  ) : (
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{
                        backgroundColor:
                          biz.category?.marker_color ?? "#1F6E55",
                      }}
                    >
                      <CategoryIcon
                        name={biz.category?.icon_name ?? "store"}
                        className="h-4 w-4"
                      />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-[13px] font-bold text-[var(--color-ink)] sm:text-sm">
                      {biz.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--color-ink-muted)] sm:text-xs">
                      {biz.category?.name ?? "Umum"} •{" "}
                      {[biz.village?.name, biz.district?.name]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <NuAffiliationBadge affiliation={biz.nu_affiliation} />
                      {biz.business_scale && (
                        <BusinessScaleBadge scale={biz.business_scale} />
                      )}
                      {biz.institutional_affiliation && (
                        <InstitutionalAffiliationBadge
                          affiliation={biz.institutional_affiliation}
                        />
                      )}
                      {biz.is_simulation && (
                        <Badge tone="revision">Simulasi</Badge>
                      )}
                    </div>
                  </div>
                </button>

                <Link
                  href={`/usaha/${biz.id}`}
                  className="inline-flex h-8 shrink-0 items-center rounded-xl bg-[var(--color-primary)] px-2.5 text-[11px] font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  Detail
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden">
      {/* Collapsible Liquid Glass Drawer (Desktop lg+) */}
      <aside
        className={cn(
          "glass-panel z-30 hidden h-full shrink-0 flex-col border-r border-white/80 transition-all duration-200 lg:flex",
          drawerOpen ? "w-96 p-4" : "w-0 overflow-hidden border-r-0 p-0"
        )}
      >
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <Filter
              className="h-4 w-4 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-bold text-[var(--color-ink)]">
              Cari &amp; Filter Usaha
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Tutup panel filter peta"
            onClick={() => setDrawerOpen(false)}
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="relative z-20 space-y-2.5">
          <div className="relative z-30">
            <MapSearchAutocomplete
              variant="desktop"
              value={searchInput}
              onChange={setSearchInput}
              businesses={initialBusinesses}
              districts={districts}
              onSelectBusiness={handleSelectAutocompleteBusiness}
              onSelectDistrict={(dist) => {
                setSearchInput("");
                setDebouncedSearch("");
                handleDistrictChange(dist.id);
              }}
              onSubmitSearch={(q) => setDebouncedSearch(q.trim())}
              placeholder="Cari usaha, UNUSIDA, RSI, BMT..."
              ariaLabel="Cari nama usaha"
            />
          </div>

          <Select
            aria-label="Filter kategori usaha"
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
          >
            <option value="">Semua Kategori Usaha</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter kecamatan Sidoarjo"
            value={selectedDistrictId}
            onChange={(e) => handleDistrictChange(e.target.value)}
          >
            <option value="">Semua Kecamatan (18 Kecamatan)</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                Kecamatan {d.name}
              </option>
            ))}
          </Select>

          <SearchableVillageCombobox
            allowAll
            allLabel="Semua Desa / Kelurahan"
            districtName={selectedDistrictObj?.name ?? null}
            villages={villages}
            value={selectedVillageId}
            onChange={handleVillageChange}
            disabled={!selectedDistrictId}
            loading={loadingVillages}
            ariaLabel="Cari dan filter desa atau kelurahan"
          />

          <div className="grid grid-cols-2 gap-2">
            <Select
              aria-label="Filter skala usaha"
              value={selectedScale}
              onChange={(e) => setSelectedScale(e.target.value)}
            >
              <option value="">Semua Skala</option>
              {BUSINESS_SCALE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter afiliasi kelembagaan"
              value={selectedAffiliation}
              onChange={(e) => setSelectedAffiliation(e.target.value)}
            >
              <option value="">Semua Afiliasi</option>
              {INSTITUTIONAL_AFFILIATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          {(isPrototypeMode || hasSimulationData) && (
            <SimulationDataBanner
              compact
              simulationCount={simulationCount > 0 ? simulationCount : undefined}
            />
          )}

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={handleReset}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Filter
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="flex-1"
              onClick={handleCenterSidoarjo}
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              Pusat Sidoarjo
            </Button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
          <span className="font-semibold text-[var(--color-ink)]">
            Usaha di Area Peta
          </span>
          <span>
            {visibleBusinesses.length} dari {businesses.length} usaha
          </span>
        </div>

        <div className="mt-2 flex-1 overflow-y-auto pr-1">
          {renderBusinessCards(false)}
        </div>
      </aside>

      {/* Kanvas Peta Interaktif Leaflet Full-Bleed */}
      <div className="relative h-full min-w-0 flex-1">
        <SidoarjoLeafletMap
          businesses={businesses}
          selectedBusinessId={selectedBusinessId}
          focusTarget={focusTarget}
          onSelectBusiness={handleFocusBusiness}
          onBoundsChange={setMapBounds}
        />

        {/* Overlay Search & Chip Kategori di Mobile */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 space-y-1.5 p-2.5 pt-safe lg:hidden">
          <div className="pointer-events-auto relative z-40 flex items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <MapSearchAutocomplete
                variant="mobile"
                value={searchInput}
                onChange={setSearchInput}
                businesses={initialBusinesses}
                districts={districts}
                onSelectBusiness={handleSelectAutocompleteBusiness}
                onSelectDistrict={(dist) => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  handleDistrictChange(dist.id);
                }}
                onSubmitSearch={(q) => setDebouncedSearch(q.trim())}
                placeholder="Cari usaha, UNUSIDA, RSI..."
                ariaLabel="Cari nama usaha di peta"
              />
            </div>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setSheetExpanded((prev) => !prev)}
              aria-label="Buka filter wilayah dan kategori"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/95 bg-white/92 text-[var(--color-primary)] shadow-sm backdrop-blur-md cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="no-scrollbar pointer-events-auto flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setSelectedCategoryId("")}
              className={cn(
                "min-h-7 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-2xs transition-colors cursor-pointer",
                !selectedCategoryId
                  ? "bg-[var(--color-primary)] text-white"
                  : "border border-white/95 bg-white/90 text-[var(--color-ink)] shadow-xs backdrop-blur-md"
              )}
            >
              Semua
            </button>
            {categories.map((cat) => {
              const selected = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  suppressHydrationWarning
                  onClick={() =>
                    setSelectedCategoryId(selected ? "" : cat.id)
                  }
                  className={cn(
                    "inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-2xs transition-colors cursor-pointer",
                    selected
                      ? "bg-[var(--color-primary)] text-white"
                      : "border border-white/95 bg-white/90 text-[var(--color-ink)] shadow-xs backdrop-blur-md"
                  )}
                >
                  <CategoryIcon name={cat.icon_name} className="h-3 w-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tombol Toggle Drawer & Info Pusat Peta di Desktop */}
        <div className="pointer-events-none absolute top-4 left-4 z-20 hidden items-center gap-2 lg:flex">
          {!drawerOpen && (
            <Button
              variant="glass"
              size="sm"
              className="pointer-events-auto"
              onClick={() => setDrawerOpen(true)}
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              Buka Filter Peta
            </Button>
          )}
          <div className="glass-panel pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--color-ink)]">
            <MapPin
              className="h-4 w-4 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            {selectedDistrictObj
              ? `Kec. ${selectedDistrictObj.name} • ${visibleBusinesses.length} usaha`
              : `Kabupaten Sidoarjo • ${visibleBusinesses.length} usaha terlihat`}
          </div>
        </div>

        {/* Container 1 (Mobile): Tombol GPS + Bottom Sheet menempel rapi di dasar kanvas peta */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-end lg:hidden">
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleCenterSidoarjo}
            aria-label="Pusatkan peta ke Kabupaten Sidoarjo"
            className="pointer-events-auto mr-3 mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/90 bg-white/92 text-[var(--color-primary)] shadow-md backdrop-blur-md cursor-pointer transition-transform active:scale-95"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          </button>

          <section
            aria-label="Panel Usaha di Area Peta"
            style={
              sheetDragY !== 0
                ? { transform: `translateY(${sheetDragY}px)` }
                : undefined
            }
            className={cn(
              "pointer-events-auto w-full rounded-t-3xl border-t border-emerald-900/10 bg-[#f4faf7]/96 px-4 pt-2 pb-3 shadow-[0_-10px_28px_-10px_rgba(17,62,48,0.18)] backdrop-blur-md",
              sheetDragY === 0 && "transition-transform duration-150"
            )}
          >
            <button
              type="button"
              suppressHydrationWarning
              onTouchStart={handleSheetTouchStart}
              onTouchMove={handleSheetTouchMove}
              onTouchEnd={handleSheetTouchEnd}
              onClick={() => {
                if (touchDraggedRef.current) {
                  touchDraggedRef.current = false;
                  return;
                }
                setSheetExpanded((prev) => !prev);
              }}
              aria-expanded={sheetExpanded}
              className="flex w-full touch-none flex-col items-center cursor-pointer select-none"
            >
              <span
                aria-hidden="true"
                className="mb-1.5 h-1.5 w-10 rounded-full bg-emerald-900/25"
              />
              <div className="flex min-h-9 w-full items-center justify-between gap-2 text-left">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[var(--color-ink)]">
                    {visibleBusinesses.length} Usaha di Area Peta
                    {selectedDistrictObj
                      ? ` • Kec. ${selectedDistrictObj.name}`
                      : ""}
                  </p>
                  <p className="truncate text-[11px] text-[var(--color-ink-muted)]">
                    {sheetExpanded
                      ? "Geser ke bawah atau ketuk untuk memperkecil"
                      : "Geser ke atas atau ketuk untuk filter & daftar"}
                  </p>
                </div>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[var(--color-primary)] shadow-2xs ring-1 ring-emerald-900/10">
                  <ChevronUp
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      sheetExpanded && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>

            {sheetExpanded && (
              <div className="mt-2.5 flex max-h-[54dvh] flex-col gap-2.5 overflow-y-auto border-t border-emerald-900/10 pt-2.5">
                <div className="relative z-20 grid grid-cols-1 gap-2">
                  <Select
                    aria-label="Filter kecamatan mobile"
                    value={selectedDistrictId}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                  >
                    <option value="">Semua Kecamatan (18 Kecamatan)</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        Kecamatan {d.name}
                      </option>
                    ))}
                  </Select>
                  <SearchableVillageCombobox
                    allowAll
                    allLabel="Semua Desa / Kelurahan"
                    districtName={selectedDistrictObj?.name ?? null}
                    villages={villages}
                    value={selectedVillageId}
                    onChange={handleVillageChange}
                    disabled={!selectedDistrictId}
                    loading={loadingVillages}
                    ariaLabel="Cari dan filter desa atau kelurahan di mobile"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      aria-label="Filter skala usaha mobile"
                      value={selectedScale}
                      onChange={(e) => setSelectedScale(e.target.value)}
                    >
                      <option value="">Semua Skala</option>
                      {BUSINESS_SCALE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                    <Select
                      aria-label="Filter afiliasi kelembagaan mobile"
                      value={selectedAffiliation}
                      onChange={(e) => setSelectedAffiliation(e.target.value)}
                    >
                      <option value="">Semua Afiliasi</option>
                      {INSTITUTIONAL_AFFILIATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={handleReset}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Filter
                  </Button>
                </div>
                {renderBusinessCards(true)}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
