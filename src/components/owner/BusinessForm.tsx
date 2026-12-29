"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { LocationPinPickerClient } from "@/components/owner/LocationPinPickerClient";
import { BusinessStatusBadge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { SearchableVillageCombobox } from "@/components/ui/SearchableVillageCombobox";
import { useToast } from "@/components/ui/toast";
import { inferCategorySlugFromName } from "@/lib/categories/infer-category";
import {
  BUSINESS_SCALE_OPTIONS,
  EMPLOYEE_COUNT_RANGE_OPTIONS,
  INSTITUTIONAL_AFFILIATION_OPTIONS,
  LEGAL_STATUS_OPTIONS,
  MANAGER_ROLE_OPTIONS,
  PARTNERSHIP_NEED_OPTIONS,
  SCALE_BASIS_OPTIONS,
  TARGET_MARKET_OPTIONS,
  getSubcategoriesForCategory,
} from "@/lib/data/lpnu-taxonomy";
import { isPointInsideSidoarjoPolygon } from "@/lib/maps/sidoarjo-boundary";
import { NU_AFFILIATION_LABELS } from "@/lib/utils";
import {
  DAY_OPTIONS,
  formatOperationalHours,
  formatPriceRange,
  formatRupiahDigits,
  parseOperationalHours,
  parsePriceRange,
  sanitizeDigits,
  type OperationalHoursDraft,
} from "@/lib/utils/business-formatters";
import type {
  BusinessScale,
  BusinessStatus,
  Category,
  District,
  EmployeeCountRange,
  InstitutionalAffiliation,
  LegalStatus,
  ManagerRole,
  NuAffiliation,
  PartnershipNeed,
  ServedEvent,
  TargetMarket,
  Village,
} from "@/types/database";

export interface UploadedPhotoDraft {
  storage_path: string;
  public_url: string;
  sort_order: 1 | 2 | 3;
  file_size_bytes: number;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
}

export interface BusinessFormInitialData {
  id: string;
  name: string;
  owner_name: string;
  category_id: string;
  district_id: string;
  village_id: string;
  address_street: string;
  latitude: number;
  longitude: number;
  google_maps_url: string | null;
  whatsapp_number: string;
  description: string;
  nu_affiliation: NuAffiliation;
  operational_hours: string | null;
  price_range: string | null;
  social_media_links: Record<string, string> | null;
  served_events: ServedEvent[] | null;
  status: BusinessStatus;
  revision_note: string | null;
  rejected_reason: string | null;
  photos: UploadedPhotoDraft[];
  has_nib_doc?: boolean;
  nib_doc?: {
    nib_number: string | null;
    nib_document_path?: string | null;
  } | null;
  subcategory?: string | null;
  established_year?: number | null;
  business_scale?: BusinessScale | null;
  scale_basis?: string | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  manager_role?: ManagerRole | null;
  institution_name?: string | null;
  products_summary?: string | null;
  production_capacity?: string | null;
  target_market?: TargetMarket | null;
  employee_count_range?: EmployeeCountRange | null;
  legal_statuses?: LegalStatus[] | null;
  partnership_needs?: PartnershipNeed[] | null;
  partnership_note?: string | null;
  show_whatsapp_public?: boolean | null;
  show_employee_public?: boolean | null;
  consent_data_processing?: boolean | null;
  consent_public_display?: boolean | null;
}

// Pengguna sering menulis "instagram.com/namausaha" tanpa https://, padahal validasi
// server mewajibkan URL lengkap. Lengkapi otomatis supaya simpan tidak gagal.
function normalizeUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value.replace(/^\/+/, "")}`;
}

interface BusinessFormProps {
  mode: "create" | "edit";
  initialData?: BusinessFormInitialData;
  backHref?: string;
}

const SERVED_EVENT_OPTIONS: ServedEvent[] = [
  "Wisuda",
  "Pengajian",
  "Haul",
  "Hajatan",
];

const AFFILIATION_OPTIONS: NuAffiliation[] = [
  "WARGA_NU",
  "SIMPATISAN_NU",
  "MITRA_NON_NU",
];

const FORM_STEPS = [
  { id: 1, title: "Identitas & Klasifikasi" },
  { id: 2, title: "Kontak & Lokasi" },
  { id: 3, title: "Legalitas, Foto & Persetujuan" },
] as const;

type FormStep = (typeof FORM_STEPS)[number]["id"];

// Key error dari server -> langkah tempat kolomnya berada
function stepForErrorKey(key: string): FormStep {
  if (
    key.startsWith("private_doc") ||
    key.startsWith("photos") ||
    key.startsWith("consent_")
  ) {
    return 3;
  }
  if (
    [
      "district_id",
      "village_id",
      "address_street",
      "latitude",
      "longitude",
      "operational_hours",
      "price_range",
      "served_events",
      "google_maps_url",
    ].includes(key) ||
    key.startsWith("social_")
  ) {
    return 2;
  }
  return 1;
}

export function BusinessForm({
  mode,
  initialData,
  backHref = "/dashboard/usaha",
}: BusinessFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [categories, setCategories] = React.useState<Category[]>([]);
  const [districts, setDistricts] = React.useState<District[]>([]);
  const [villages, setVillages] = React.useState<Village[]>([]);
  const [masterLoading, setMasterLoading] = React.useState(true);

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [ownerName, setOwnerName] = React.useState(initialData?.owner_name ?? "");
  const [categoryId, setCategoryId] = React.useState(initialData?.category_id ?? "");
  const categoryTouchedRef = React.useRef(Boolean(initialData?.category_id));
  const [autoCategoryApplied, setAutoCategoryApplied] = React.useState(false);
  const [districtId, setDistrictId] = React.useState(initialData?.district_id ?? "");
  const [villageId, setVillageId] = React.useState(initialData?.village_id ?? "");
  const [addressStreet, setAddressStreet] = React.useState(
    initialData?.address_street ?? ""
  );
  const [latitude, setLatitude] = React.useState<number | null>(() => {
    const n = Number(initialData?.latitude);
    return initialData && Number.isFinite(n) ? n : -7.4478;
  });
  const [longitude, setLongitude] = React.useState<number | null>(() => {
    const n = Number(initialData?.longitude);
    return initialData && Number.isFinite(n) ? n : 112.7183;
  });
  const [whatsappNumber, setWhatsappNumber] = React.useState(
    initialData?.whatsapp_number ?? ""
  );
  const [description, setDescription] = React.useState(
    initialData?.description ?? ""
  );
  const [nuAffiliation, setNuAffiliation] = React.useState<NuAffiliation>(
    initialData?.nu_affiliation ?? "WARGA_NU"
  );

  // Opsional (terstruktur: Hari & Jam Operasional + Rentang Harga 2 kolom)
  const [hoursDraft, setHoursDraft] = React.useState<OperationalHoursDraft>(() =>
    parseOperationalHours(initialData?.operational_hours)
  );
  const initialPrices = React.useMemo(
    () => parsePriceRange(initialData?.price_range),
    [initialData?.price_range]
  );
  const [minPrice, setMinPrice] = React.useState(initialPrices.minPrice);
  const [maxPrice, setMaxPrice] = React.useState(initialPrices.maxPrice);
  const [instagramUrl, setInstagramUrl] = React.useState(
    initialData?.social_media_links?.instagram ?? ""
  );
  const [websiteUrl, setWebsiteUrl] = React.useState(
    initialData?.social_media_links?.website ?? ""
  );
  const [servedEvents, setServedEvents] = React.useState<ServedEvent[]>(
    initialData?.served_events ?? []
  );

  // Foto 1-3 & NIB privat
  const [photos, setPhotos] = React.useState<UploadedPhotoDraft[]>(
    initialData?.photos ?? []
  );
  const [nibNumber, setNibNumber] = React.useState(
    initialData?.nib_doc?.nib_number ?? ""
  );
  const [nibDocPath, setNibDocPath] = React.useState<string | null>(null);
  const [nibUploadedLabel, setNibUploadedLabel] = React.useState<string | null>(
    initialData?.has_nib_doc ? "Dokumen NIB tersimpan aman (Privat)" : null
  );

  // Atribut terstruktur LPNU & Persetujuan UU PDP
  const [subcategory, setSubcategory] = React.useState(
    initialData?.subcategory ?? ""
  );
  const [establishedYear, setEstablishedYear] = React.useState(
    initialData?.established_year ? String(initialData.established_year) : ""
  );
  const [businessScale, setBusinessScale] = React.useState<BusinessScale | "">(
    initialData?.business_scale ?? ""
  );
  const [scaleBasis, setScaleBasis] = React.useState(
    initialData?.scale_basis ?? ""
  );
  const [institutionalAffiliation, setInstitutionalAffiliation] =
    React.useState<InstitutionalAffiliation | "">(
      initialData?.institutional_affiliation ?? "WARGA_NAHDLIYIN"
    );
  const [managerRole, setManagerRole] = React.useState<ManagerRole | "">(
    initialData?.manager_role ?? "PEMILIK_LANGSUNG"
  );
  const [institutionName, setInstitutionName] = React.useState(
    initialData?.institution_name ?? ""
  );
  const [productsSummary, setProductsSummary] = React.useState(
    initialData?.products_summary ?? ""
  );
  const [productionCapacity, setProductionCapacity] = React.useState(
    initialData?.production_capacity ?? ""
  );
  const [targetMarket, setTargetMarket] = React.useState<TargetMarket | "">(
    initialData?.target_market ?? ""
  );
  const [employeeCountRange, setEmployeeCountRange] = React.useState<
    EmployeeCountRange | ""
  >(initialData?.employee_count_range ?? "");
  const [legalStatuses, setLegalStatuses] = React.useState<LegalStatus[]>(
    initialData?.legal_statuses ?? []
  );
  const [partnershipNeeds, setPartnershipNeeds] = React.useState<
    PartnershipNeed[]
  >(initialData?.partnership_needs ?? []);
  const [partnershipNote, setPartnershipNote] = React.useState(
    initialData?.partnership_note ?? ""
  );
  const [showWhatsappPublic, setShowWhatsappPublic] = React.useState<boolean>(
    initialData?.show_whatsapp_public ?? true
  );
  const [showEmployeePublic, setShowEmployeePublic] = React.useState<boolean>(
    initialData?.show_employee_public ?? true
  );
  const [consentDataProcessing, setConsentDataProcessing] =
    React.useState<boolean>(
      mode === "edit" ? (initialData?.consent_data_processing ?? true) : false
    );
  const [consentPublicDisplay, setConsentPublicDisplay] =
    React.useState<boolean>(
      mode === "edit" ? (initialData?.consent_public_display ?? true) : false
    );

  const [locatingUser, setLocatingUser] = React.useState(false);
  const [geocodingAddress, setGeocodingAddress] = React.useState(false);
  const [autoGeocodeHint, setAutoGeocodeHint] = React.useState<string | null>(
    null
  );
  const hasManualPinRef = React.useRef<boolean>(mode === "edit");
  const lastGeocodedQueryRef = React.useRef<string>("");
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [uploadingNib, setUploadingNib] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>(
    {}
  );
  const [formError, setFormError] = React.useState<string | null>(null);
  const formErrorRef = React.useRef<HTMLDivElement | null>(null);
  const formRef = React.useRef<HTMLFormElement | null>(null);
  const [step, setStep] = React.useState<FormStep>(1);

  const goToStep = React.useCallback((next: FormStep) => {
    setStep(next);
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  // Cek kolom wajib di langkah aktif sebelum lanjut; step lain cuma disembunyikan (CSS)
  // jadi state & validasi bawaan browser tetap utuh.
  function goNext() {
    const container = formRef.current?.querySelector<HTMLElement>(
      `[data-step="${step}"]`
    );
    if (container) {
      const fields = container.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >("input, select, textarea");
      for (const field of Array.from(fields)) {
        if (!field.checkValidity()) {
          field.reportValidity();
          return;
        }
      }
    }
    if (step < FORM_STEPS.length) goToStep((step + 1) as FormStep);
  }

  function goPrev() {
    if (step > 1) goToStep((step - 1) as FormStep);
  }

  // Saat submit, browser menolak kolom wajib yang ada di langkah tersembunyi.
  // Pindahkan ke langkah itu supaya pengguna melihat kolom yang belum diisi.
  function handleInvalidCapture(e: React.FormEvent<HTMLFormElement>) {
    const target = e.target as HTMLElement;
    const owner = target.closest<HTMLElement>("[data-step]");
    const ownerStep = Number(owner?.dataset.step) as FormStep;
    if (ownerStep && ownerStep !== step) {
      setStep(ownerStep);
      window.setTimeout(() => {
        (target as HTMLInputElement).reportValidity?.();
      }, 50);
    }
  }

  // Pesan error tampil di atas form yang panjang; di HP tombol simpan ada di paling bawah,
  // jadi tanpa scroll otomatis pengguna tidak tahu kenapa data gagal tersimpan.
  React.useEffect(() => {
    const keys = Object.keys(fieldErrors);
    if (keys.length === 0) return;
    const target = Math.min(...keys.map(stepForErrorKey)) as FormStep;
    setStep(target);
  }, [fieldErrors]);

  React.useEffect(() => {
    if (formError && formErrorRef.current) {
      formErrorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [formError]);

  React.useEffect(() => {
    let active = true;
    async function loadMaster() {
      setMasterLoading(true);
      try {
        const [catRes, regRes, profRes] = await Promise.all([
          fetch("/api/master/categories"),
          fetch("/api/master/regions"),
          mode === "create" ? fetch("/api/profile") : Promise.resolve(null),
        ]);

        const catJson = await catRes.json();
        const regJson = await regRes.json();

        if (!active) return;

        if (catRes.ok && catJson.success) {
          setCategories(catJson.data ?? []);
        }
        if (regRes.ok && regJson.success) {
          setDistricts(regJson.data?.districts ?? []);
          setVillages(regJson.data?.villages ?? []);
        }
        if (profRes && profRes.ok) {
          const profJson = await profRes.json();
          if (profJson.success && profJson.data) {
            setOwnerName((prev) => prev || profJson.data.full_name || "");
            setWhatsappNumber(
              (prev) => prev || profJson.data.whatsapp_number || ""
            );
          }
        }
      } catch {
        if (active) {
          setFormError("Gagal memuat data kecamatan dan kategori.");
        }
      } finally {
        if (active) setMasterLoading(false);
      }
    }
    void loadMaster();
    return () => {
      active = false;
    };
  }, [mode]);

  React.useEffect(() => {
    if (mode !== "create" || categoryTouchedRef.current || categories.length === 0) {
      return;
    }
    const inferredSlug = inferCategorySlugFromName(name);
    if (!inferredSlug) return;
    const matched = categories.find((c) => c.slug === inferredSlug);
    if (!matched) return;
    setCategoryId((prev) => {
      if (prev === matched.id) return prev;
      setSubcategory("");
      return matched.id;
    });
    setAutoCategoryApplied(true);
  }, [mode, name, categories]);

  const selectedCategory = React.useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  const availableSubcategories = React.useMemo(
    () =>
      getSubcategoriesForCategory(
        selectedCategory?.slug,
        selectedCategory?.subcategories
      ),
    [selectedCategory]
  );

  const selectedDistrict = React.useMemo(
    () => districts.find((d) => d.id === districtId) ?? null,
    [districts, districtId]
  );

  const filteredVillages = React.useMemo(() => {
    if (!districtId) return [];
    return villages.filter((v) => v.district_id === districtId);
  }, [villages, districtId]);

  const selectedVillage = React.useMemo(
    () => filteredVillages.find((v) => v.id === villageId) ?? null,
    [filteredVillages, villageId]
  );

  const handleGeocodeAddress = React.useCallback(
    async (options?: { silent?: boolean; signal?: AbortSignal }) => {
      const trimmedAddress = addressStreet.trim();
      if (trimmedAddress.length < 5 && !selectedVillage) {
        if (!options?.silent) {
          showToast({
            title: "Alamat belum lengkap",
            description:
              "Pilih kecamatan/desa atau ketik alamat jalan terlebih dahulu.",
            variant: "info",
          });
        }
        return;
      }

      setGeocodingAddress(true);
      try {
        const res = await fetch("/api/maps/geocode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: options?.signal,
          body: JSON.stringify({
            address: trimmedAddress,
            village: selectedVillage?.name ?? "",
            district: selectedDistrict?.name ?? "",
          }),
        });
        const json = await res.json();
        if (options?.signal?.aborted) return;

        if (!res.ok || !json.success || !json.data) {
          if (!options?.silent) {
            showToast({
              title: "Titik belum ditemukan otomatis",
              description:
                json?.error?.message ??
                "Silakan klik atau geser pin langsung di peta.",
              variant: "info",
            });
          } else {
            setAutoGeocodeHint(null);
          }
          return;
        }

        const nextLat = Number(json.data.latitude);
        const nextLng = Number(json.data.longitude);
        if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) return;

        setLatitude(nextLat);
        setLongitude(nextLng);

        const hint =
          json.data.precision === "address"
            ? "Titik koordinat otomatis ditemukan dari alamat. Anda tetap bisa menggeser pin di peta bila perlu."
            : "Titik otomatis diarahkan ke area desa/kelurahan. Geser pin di peta untuk lokasi yang lebih presisi.";
        setAutoGeocodeHint(hint);

        if (!options?.silent) {
          showToast({
            title: "Koordinat alamat ditemukan",
            description: `${nextLat.toFixed(6)}, ${nextLng.toFixed(6)}`,
            variant: "success",
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (!options?.silent) {
          showToast({
            title: "Gagal mencari koordinat alamat",
            description: "Silakan klik atau geser pin langsung di peta.",
            variant: "error",
          });
        }
      } finally {
        if (!options?.signal?.aborted) {
          setGeocodingAddress(false);
        }
      }
    },
    [addressStreet, selectedDistrict?.name, selectedVillage, showToast]
  );

  // Auto-geocode debounced saat mengetik alamat pada formulir pendaftaran baru
  React.useEffect(() => {
    if (mode !== "create") return;
    if (hasManualPinRef.current) return;
    const trimmed = addressStreet.trim();
    if (!districtId || trimmed.length < 8) return;

    const queryKey = `${districtId}|${villageId}|${trimmed.toLowerCase()}`;
    if (lastGeocodedQueryRef.current === queryKey) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      lastGeocodedQueryRef.current = queryKey;
      void handleGeocodeAddress({ silent: true, signal: controller.signal });
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, districtId, villageId, addressStreet, handleGeocodeAddress]);

  function handleDistrictChange(nextDistrictId: string) {
    setDistrictId(nextDistrictId);
    setVillageId("");
    const found = districts.find((d) => d.id === nextDistrictId);
    if (found && mode === "create") {
      const nextLat = Number(found.center_lat);
      const nextLng = Number(found.center_lng);
      if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
        setLatitude(nextLat);
        setLongitude(nextLng);
      }
    }
  }

  function handleUseCurrentLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      showToast({
        title: "GPS tidak tersedia",
        description:
          "Perangkat atau browser Anda belum mendukung deteksi lokasi otomatis. Silakan klik atau geser pin langsung di peta.",
        variant: "info",
      });
      return;
    }

    setLocatingUser(true);
    setFormError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        const insideSidoarjo = isPointInsideSidoarjoPolygon(lat, lng);

        if (!insideSidoarjo) {
          setLocatingUser(false);
          showToast({
            title: "Lokasi terdeteksi di luar Kabupaten Sidoarjo",
            description:
              "Posisi GPS Anda berada di luar batas Sidoarjo. Silakan klik atau geser pin langsung pada peta di bawah.",
            variant: "error",
          });
          return;
        }

        hasManualPinRef.current = true;
        setLatitude(lat);
        setLongitude(lng);
        setAutoGeocodeHint(null);
        setLocatingUser(false);
        showToast({
          title: "Lokasi saat ini berhasil digunakan",
          description: `Titik disetel ke ${lat}, ${lng}. Anda tetap bisa menggeser pin jika perlu penyesuaian.`,
          variant: "success",
        });
      },
      (err) => {
        setLocatingUser(false);
        let desc =
          "Silakan klik langsung di peta atau geser pin untuk menentukan titik usaha.";
        if (err.code === err.PERMISSION_DENIED) {
          desc =
            "Izin akses lokasi ditolak oleh browser. Aktifkan izin lokasi atau pilih titik langsung pada peta di bawah.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          desc =
            "Sinyal GPS tidak tersedia saat ini. Pilih atau geser pin langsung pada peta di bawah.";
        } else if (err.code === err.TIMEOUT) {
          desc =
            "Waktu deteksi lokasi habis. Coba lagi atau pilih titik langsung pada peta.";
        }
        showToast({
          title: "Tidak dapat mengambil lokasi saat ini",
          description: desc,
          variant: "error",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (photos.length >= 3) {
      showToast({
        title: "Maksimal 3 foto usaha",
        description: "Hapus salah satu foto terlebih dahulu untuk mengganti.",
        variant: "info",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast({
        title: "Ukuran foto terlalu besar",
        description: "Ukuran maksimal per foto adalah 2 MB.",
        variant: "error",
      });
      return;
    }

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "photo");

      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal mengunggah foto",
          description: json?.error?.message ?? "Format didukung: JPG, PNG, WebP.",
          variant: "error",
        });
        return;
      }

      setPhotos((prev) => {
        const nextOrder = (prev.length + 1) as 1 | 2 | 3;
        return [
          ...prev,
          {
            storage_path: json.data.storage_path,
            public_url: json.data.public_url,
            sort_order: nextOrder,
            file_size_bytes: json.data.file_size_bytes,
            mime_type: json.data.mime_type,
          },
        ];
      });

      showToast({
        title: "Foto berhasil diunggah",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Terjadi gangguan saat mengunggah foto",
        variant: "error",
      });
    } finally {
      setUploadingPhoto(false);
    }
  }

  function movePhoto(index: number, direction: -1 | 1) {
    setPhotos((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const cloned = [...prev];
      const temp = cloned[index];
      cloned[index] = cloned[target];
      cloned[target] = temp;
      return cloned.map((p, idx) => ({
        ...p,
        sort_order: (idx + 1) as 1 | 2 | 3,
      }));
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((p, idx) => ({ ...p, sort_order: (idx + 1) as 1 | 2 | 3 }))
    );
  }

  async function handleNibUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast({
        title: "Ukuran berkas NIB terlalu besar",
        description: "Maksimal ukuran berkas NIB adalah 5 MB.",
        variant: "error",
      });
      return;
    }

    setUploadingNib(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "nib");

      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal mengunggah dokumen NIB",
          description: json?.error?.message ?? "Format didukung: PDF, JPG, PNG.",
          variant: "error",
        });
        return;
      }

      setNibDocPath(json.data.storage_path);
      setNibUploadedLabel(`Terunggah: ${file.name} (Privat)`);
      showToast({
        title: "Dokumen NIB berhasil diunggah ke penyimpanan privat",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Gagal mengunggah berkas NIB",
        variant: "error",
      });
    } finally {
      setUploadingNib(false);
    }
  }

  function toggleEvent(ev: ServedEvent) {
    setServedEvents((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev]
    );
  }

  function toggleLegalStatus(ls: LegalStatus) {
    setLegalStatuses((prev) =>
      prev.includes(ls) ? prev.filter((item) => item !== ls) : [...prev, ls]
    );
  }

  function togglePartnershipNeed(pn: PartnershipNeed) {
    setPartnershipNeeds((prev) =>
      prev.includes(pn) ? prev.filter((item) => item !== pn) : [...prev, pn]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (
      latitude === null ||
      longitude === null ||
      !isPointInsideSidoarjoPolygon(latitude, longitude)
    ) {
      setStep(2);
      setFormError(
        "Koordinat peta wajib berada di dalam wilayah Kabupaten Sidoarjo."
      );
      return;
    }

    if (minPrice && maxPrice && Number(maxPrice) < Number(minPrice)) {
      setStep(2);
      setFormError(
        "Harga maksimal harus lebih besar atau sama dengan harga minimal."
      );
      return;
    }

    if (photos.length < 1) {
      setStep(3);
      setFormError("Unggah minimal 1 foto usaha (maksimal 3 foto).");
      return;
    }

    if (nibNumber.trim().length > 0 && !/^\d{13}$/.test(nibNumber.trim())) {
      setStep(3);
      setFormError("Nomor NIB wajib berupa 13 digit angka.");
      return;
    }

    if (mode === "create" && (!consentDataProcessing || !consentPublicDisplay)) {
      setStep(3);
      setFormError(
        "Centang persetujuan pemrosesan data dan persetujuan publikasi profil usaha terlebih dahulu."
      );
      return;
    }

    const parsedYear = establishedYear.trim()
      ? Number(establishedYear.trim())
      : null;

    const formattedHours = formatOperationalHours(hoursDraft);
    const formattedPrice = formatPriceRange(minPrice, maxPrice);

    const socialLinks: Record<string, string> = {};
    const normalizedInstagram = normalizeUrl(instagramUrl);
    const normalizedWebsite = normalizeUrl(websiteUrl);
    if (normalizedInstagram) socialLinks.instagram = normalizedInstagram;
    if (normalizedWebsite) socialLinks.website = normalizedWebsite;
    setInstagramUrl(normalizedInstagram);
    setWebsiteUrl(normalizedWebsite);

    const payload: Record<string, unknown> = {
      name: name.trim(),
      owner_name: ownerName.trim(),
      category_id: categoryId,
      subcategory: subcategory.trim() || null,
      established_year:
        parsedYear && Number.isInteger(parsedYear) ? parsedYear : null,
      district_id: districtId,
      village_id: villageId,
      address_street: addressStreet.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      whatsapp_number: whatsappNumber.trim(),
      description: description.trim(),
      nu_affiliation: nuAffiliation,
      business_scale: businessScale || null,
      scale_basis: scaleBasis.trim() || null,
      institutional_affiliation: institutionalAffiliation || null,
      manager_role: managerRole || null,
      institution_name: institutionName.trim() || null,
      products_summary: productsSummary.trim() || null,
      production_capacity: productionCapacity.trim() || null,
      target_market: targetMarket || null,
      employee_count_range: employeeCountRange || null,
      legal_statuses: legalStatuses,
      partnership_needs: partnershipNeeds,
      partnership_note: partnershipNote.trim() || null,
      show_whatsapp_public: showWhatsappPublic,
      show_employee_public: showEmployeePublic,
      consent_data_processing: consentDataProcessing,
      consent_public_display: consentPublicDisplay,
      operational_hours: formattedHours,
      price_range: formattedPrice,
      social_media_links: socialLinks,
      google_maps_url: initialData?.google_maps_url ?? null,
      served_events: servedEvents,
      photos: photos.map((p, idx) => ({
        ...p,
        sort_order: idx + 1,
      })),
    };

    // Server melakukan upsert penuh pada dokumen privat. Kalau hanya nomor atau hanya
    // berkas yang diubah, nilai lama yang tidak diubah wajib ikut dikirim agar tidak terhapus.
    const savedNibNumber = initialData?.nib_doc?.nib_number ?? "";
    const savedNibPath = initialData?.nib_doc?.nib_document_path ?? null;
    const nibChanged =
      nibNumber.trim() !== savedNibNumber.trim() || Boolean(nibDocPath);
    if (nibChanged && (nibNumber.trim() || nibDocPath || savedNibPath)) {
      payload.private_doc = {
        nib_number: nibNumber.trim() || null,
        nib_document_path: nibDocPath || savedNibPath || null,
      };
    }

    if (
      mode === "edit" &&
      (initialData?.status === "REVISION" || initialData?.status === "INACTIVE")
    ) {
      payload.resubmit = true;
    }

    if (submitting) return;
    setSubmitting(true);
    let saved = false;
    try {
      const endpoint =
        mode === "create"
          ? "/api/businesses"
          : `/api/businesses/${initialData?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        const details: Record<string, string[]> = json?.error?.details ?? {};
        // Error tautan dikirim server dengan key "social_media_links.instagram" dst.
        // Petakan ke key yang dibaca input supaya pesannya muncul di kolom yang benar.
        const mapped: Record<string, string[]> = { ...details };
        for (const [key, messages] of Object.entries(details)) {
          if (key.startsWith("social_media_links.")) {
            mapped[key.replace("social_media_links.", "social_")] = messages;
          }
        }
        setFieldErrors(mapped);
        setFormError(
          json?.error?.message ??
            "Data belum tersimpan. Periksa kolom yang ditandai merah."
        );
        showToast({
          title: "Data belum tersimpan",
          description:
            json?.error?.message ?? "Periksa kolom yang ditandai merah.",
          variant: "error",
        });
        return;
      }

      saved = true;
      showToast({
        title:
          mode === "create" ? "Usaha terkirim" : "Perubahan tersimpan",
        description:
          mode === "create"
            ? "Admin LPNU akan mengecek data Anda dulu sebelum tampil di peta."
            : json?.data?.status === "PENDING" &&
              initialData?.status !== "PENDING"
            ? "Karena ada data utama yang diubah, usaha ini dicek ulang oleh admin."
            : "Data usaha sudah diperbarui.",
        variant: "success",
      });
      router.push(backHref);
      router.refresh();
    } catch {
      setFormError(
        "Koneksi terputus saat menyimpan. Cek internet Anda lalu coba lagi."
      );
    } finally {
      // Tetap kunci tombol setelah berhasil supaya tidak terkirim dua kali selama pindah halaman
      if (!saved) setSubmitting(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onInvalidCapture={handleInvalidCapture}
      className="space-y-4 sm:space-y-6"
    >
      {mode === "edit" && initialData && (
        <div className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Status Saat Ini:
            </span>
            <BusinessStatusBadge status={initialData.status} />
          </div>
          {initialData.status === "APPROVED" && (
            <p className="flex items-center gap-1.5 rounded-xl bg-[#ecfdf5] px-3 py-1.5 text-xs font-medium text-[#065f46] sm:text-xs">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#059669]" />
              Mengubah nama, kategori, alamat, koordinat, WhatsApp, deskripsi, atau foto akan mengembalikan status ke Menunggu Verifikasi.
            </p>
          )}
          {initialData.status === "INACTIVE" && (
            <p className="flex items-center gap-1.5 rounded-xl bg-[#ecfdf5] px-3 py-1.5 text-xs font-medium text-[#065f46] sm:text-xs">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#059669]" />
              Usaha ini sedang nonaktif. Menyimpan perubahan di sini akan mengajukan aktivasi ulang, atau aktifkan langsung lewat Daftar Usaha Saya.
            </p>
          )}
        </div>
      )}

      {mode === "edit" &&
        initialData?.status === "REVISION" &&
        initialData.revision_note && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50/95 p-3.5 text-xs text-rose-950 sm:p-4 sm:text-sm">
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              Catatan Revisi dari Admin LPNU:
            </p>
            <p className="mt-1">{initialData.revision_note}</p>
            <p className="mt-1.5 text-xs text-rose-800">
              Setelah diperbaiki, tombol simpan di bawah akan otomatis mengajukan ulang verifikasi.
            </p>
          </div>
        )}

      {formError && (
        <div
          ref={formErrorRef}
          role="alert"
          className="scroll-mt-24 rounded-2xl border border-rose-300 bg-rose-50/95 p-3.5 text-xs font-medium text-rose-800 sm:text-sm"
        >
          {formError}
        </div>
      )}

      {/* Indikator langkah */}
      <nav aria-label="Langkah pengisian" className="rounded-2xl border border-slate-200/80 bg-white p-2 sm:p-3">
        <ol className="grid grid-cols-3 gap-1.5 sm:gap-3">
          {FORM_STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            return (
              <li key={s.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goToStep(s.id)}
                  aria-current={current ? "step" : undefined}
                  className={`flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-left transition sm:px-3 ${
                    current ? "bg-emerald-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                      current
                        ? "bg-[#059669] text-white"
                        : done
                        ? "bg-emerald-100 text-emerald-700"
                        : "border border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-medium text-slate-500">
                      Langkah {s.id}
                    </span>
                    <span
                      className={`block truncate text-xs font-semibold sm:text-sm ${
                        current ? "text-slate-900" : "text-slate-600"
                      }`}
                    >
                      {s.title}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div data-step="1" className={step === 1 ? "space-y-4 sm:space-y-6" : "hidden"}>
      {/* Bagian 1: Identitas Wajib */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Identitas Pokok Usaha (Wajib)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Informasi ini tampil pada peta publik Peta Perekonomian NU Sidoarjo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Nama Usaha"
            placeholder="Contoh: Warung Soto Cak Har"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name?.[0]}
            required
          />

          <Input
            label="Nama Pemilik / Pengelola"
            placeholder="Nama lengkap pemilik usaha"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            error={fieldErrors.owner_name?.[0]}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Kategori Usaha *
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                categoryTouchedRef.current = true;
                setAutoCategoryApplied(false);
                setCategoryId(e.target.value);
                setSubcategory("");
              }}
              disabled={masterLoading}
              required
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Kategori Usaha --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {fieldErrors.category_id?.[0] && (
              <p className="text-xs font-medium text-rose-600">
                {fieldErrors.category_id[0]}
              </p>
            )}
            {selectedCategory && (
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-[var(--color-soft-tint)]/80 px-2.5 py-1.5 text-xs text-[var(--color-ink)]">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                  style={{ backgroundColor: selectedCategory.marker_color }}
                >
                  <CategoryIcon
                    name={selectedCategory.icon_name}
                    className="h-3.5 w-3.5"
                  />
                </span>
                <span className="truncate font-medium">
                  {autoCategoryApplied ? "Kategori & ikon terdeteksi otomatis: " : "Ikon peta otomatis: "}
                  <strong className="text-[var(--color-primary)]">
                    {selectedCategory.name}
                  </strong>{" "}
                  {autoCategoryApplied
                    ? "(bisa diubah manual bila kurang sesuai)"
                    : "(tampil otomatis di peta & direktori)"}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Subkategori Usaha (Opsional)
            </label>
            {availableSubcategories.length > 0 ? (
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                disabled={masterLoading || !categoryId}
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
              >
                <option value="">-- Pilih Subkategori (Sesuai Kategori) --</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                placeholder="Contoh: Tambak Bandeng / Warung Kopi"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
              />
            )}
          </div>

          <Input
            label="Nomor WhatsApp Usaha"
            placeholder="Masukkan nomor WhatsApp aktif"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            hint="Nomor ini digunakan pengunjung untuk menghubungi usaha Anda."
            error={fieldErrors.whatsapp_number?.[0]}
            required
          />

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label className="text-sm font-semibold text-slate-900">
              Afiliasi Komunitas NU <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {AFFILIATION_OPTIONS.map((aff) => (
                <button
                  key={aff}
                  type="button"
                  onClick={() => setNuAffiliation(aff)}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all sm:text-sm ${
                    nuAffiliation === aff
                      ? "border-[var(--color-primary)] bg-[var(--color-soft-tint)] text-[var(--color-primary)] shadow-sm"
                      : "border-slate-200/80 bg-white/70 text-[var(--color-ink-muted)] hover:bg-white"
                  }`}
                >
                  {NU_AFFILIATION_LABELS[aff]}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <Textarea
              label="Deskripsi Singkat Usaha (Maks. 300 karakter)"
              placeholder="Jelaskan produk/jasa unggulan usaha Anda..."
              maxLength={300}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              hint={`${description.length}/300 karakter`}
              error={fieldErrors.description?.[0]}
              required
            />
          </div>
        </div>
      </Card>

      {/* Bagian 5: Klasifikasi Skala, Kelembagaan NU, Kegiatan Usaha & Kemitraan */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Klasifikasi Skala (PP 7/2021), Kelembagaan &amp; Kebutuhan Kemitraan
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Membantu PCNU &amp; LPNU memetakan potensi usaha, memperjelas afiliasi kelembagaan, dan mencocokkan peluang mitra.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Skala Usaha (Mengacu PP No. 7 Tahun 2021)
            </label>
            <select
              value={businessScale}
              onChange={(e) =>
                setBusinessScale(e.target.value as BusinessScale | "")
              }
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Skala Usaha --</option>
              {BUSINESS_SCALE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {businessScale && (
              <p className="text-xs text-[var(--color-ink-muted)]">
                {
                  BUSINESS_SCALE_OPTIONS.find((o) => o.value === businessScale)
                    ?.description
                }
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Dasar Klasifikasi Skala
            </label>
            <select
              value={scaleBasis}
              onChange={(e) => setScaleBasis(e.target.value)}
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Dasar Penetapan Skala --</option>
              {SCALE_BASIS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Status Afiliasi Kelembagaan
            </label>
            <select
              value={institutionalAffiliation}
              onChange={(e) =>
                setInstitutionalAffiliation(
                  e.target.value as InstitutionalAffiliation | ""
                )
              }
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              {INSTITUTIONAL_AFFILIATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Peran Penanggung Jawab
            </label>
            <select
              value={managerRole}
              onChange={(e) =>
                setManagerRole(e.target.value as ManagerRole | "")
              }
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              {MANAGER_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Nama Lembaga / Pesantren / Banom / Koperasi Induk (Jika Ada)"
            placeholder="Contoh: MWC NU Waru / Ponpes Bumi Shalawat / Kopontren"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            maxLength={120}
          />

          <Input
            label="Tahun Mulai Beroperasi (Opsional)"
            type="number"
            inputMode="numeric"
            min={1900}
            max={new Date().getFullYear()}
            placeholder="Contoh: 2018"
            value={establishedYear}
            onChange={(e) => setEstablishedYear(e.target.value)}
            error={fieldErrors.established_year?.[0]}
          />

          <div className="md:col-span-2">
            <Input
              label="Produk / Jasa Utama yang Dihasilkan (Opsional)"
              placeholder="Contoh: Bandeng presto vacuum, katering nasi kotak harian, jasa desain kemasan"
              value={productsSummary}
              onChange={(e) => setProductsSummary(e.target.value)}
              maxLength={240}
            />
          </div>

          <Input
            label="Kapasitas / Kisaran Produksi (Opsional)"
            placeholder="Contoh: 200 porsi/hari atau 500 kg/bulan"
            value={productionCapacity}
            onChange={(e) => setProductionCapacity(e.target.value)}
            maxLength={120}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Pasar yang Dilayani
            </label>
            <select
              value={targetMarket}
              onChange={(e) =>
                setTargetMarket(e.target.value as TargetMarket | "")
              }
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Jangkauan Pasar --</option>
              {TARGET_MARKET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Rentang Jumlah Tenaga Kerja
            </label>
            <select
              value={employeeCountRange}
              onChange={(e) =>
                setEmployeeCountRange(e.target.value as EmployeeCountRange | "")
              }
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Rentang Tenaga Kerja --</option>
              {EMPLOYEE_COUNT_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Status Legalitas yang Dimiliki (Informasi Publik Tanpa Nomor Dokumen)
            </label>
            <div className="flex flex-wrap gap-2">
              {LEGAL_STATUS_OPTIONS.map((opt) => {
                const active = legalStatuses.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleLegalStatus(opt.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                        : "border-slate-200 bg-white/75 text-[var(--color-ink-muted)] hover:bg-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Kebutuhan &amp; Peluang Kemitraan Usaha (Opsional)
            </label>
            <div className="flex flex-wrap gap-2">
              {PARTNERSHIP_NEED_OPTIONS.map((opt) => {
                const active = partnershipNeeds.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => togglePartnershipNeed(opt.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--color-primary)] bg-[var(--color-soft-tint)] text-[var(--color-primary)]"
                        : "border-slate-200 bg-white/75 text-[var(--color-ink-muted)] hover:bg-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <Input
              label="Detail Kebutuhan Kemitraan / Bahan Baku (Opsional)"
              placeholder="Contoh: Membutuhkan pemasok tepung beras rutin atau mitra reseller di wilayah Porong & Jabon"
              value={partnershipNote}
              onChange={(e) => setPartnershipNote(e.target.value)}
              maxLength={240}
            />
          </div>
        </div>
      </Card>
      </div>

      <div data-step="2" className={step === 2 ? "space-y-4 sm:space-y-6" : "hidden"}>
      {/* Bagian 2: Lokasi & Peta Sidoarjo */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Lokasi Kabupaten Sidoarjo &amp; Titik Peta (Wajib)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Pilih kecamatan &amp; desa, lalu klik peta, geser pin, atau gunakan GPS lokasi saat ini (dibatasi khusus wilayah Kab. Sidoarjo).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Kecamatan (Kabupaten Sidoarjo) *
            </label>
            <select
              value={districtId}
              onChange={(e) => handleDistrictChange(e.target.value)}
              disabled={masterLoading}
              required
              className="glass-input h-11 w-full rounded-xl px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
            >
              <option value="">-- Pilih Kecamatan --</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {fieldErrors.district_id?.[0] && (
              <p className="text-xs font-medium text-rose-600">
                {fieldErrors.district_id[0]}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="business-village"
              className="text-sm font-semibold text-slate-900"
            >
              Desa / Kelurahan *
            </label>
            <SearchableVillageCombobox
              id="business-village"
              villages={filteredVillages}
              value={villageId}
              onChange={setVillageId}
              districtName={selectedDistrict?.name ?? null}
              disabled={!districtId || masterLoading}
              loading={masterLoading}
              allowAll={false}
              required
              ariaLabel="Cari dan pilih desa atau kelurahan"
              error={fieldErrors.village_id?.[0]}
            />
          </div>

          <div className="md:col-span-2">
            <Input
              label="Alamat Jalan / Dusun / RT-RW"
              placeholder="Contoh: Jl. Majapahit No. 45, RT 03/RW 02"
              value={addressStreet}
              onChange={(e) => setAddressStreet(e.target.value)}
              error={fieldErrors.address_street?.[0]}
              required
            />
            {geocodingAddress ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
                Mencari titik koordinat alamat...
              </p>
            ) : autoGeocodeHint ? (
              <p className="mt-1 text-xs font-medium text-emerald-700">
                {autoGeocodeHint}
              </p>
            ) : null}
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                Titik Lokasi Usaha di Peta (Klik peta, geser pin, atau gunakan GPS)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    lastGeocodedQueryRef.current = `${districtId}|${villageId}|${addressStreet.trim().toLowerCase()}`;
                    void handleGeocodeAddress({ silent: false });
                  }}
                  isLoading={geocodingAddress}
                  disabled={!districtId && addressStreet.trim().length < 5}
                >
                  <Search className="h-3.5 w-3.5" />
                  Cari Titik dari Alamat
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleUseCurrentLocation}
                  isLoading={locatingUser}
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  Gunakan Lokasi Saya Saat Ini
                </Button>
                <span className="rounded-lg bg-[var(--color-soft-tint)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-primary)]">
                  {latitude !== null && longitude !== null
                    ? `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
                    : "Belum ditentukan"}
                </span>
              </div>
            </div>

            <LocationPinPickerClient
              latitude={latitude}
              longitude={longitude}
              focusLat={
                selectedDistrict && Number.isFinite(Number(selectedDistrict.center_lat))
                  ? Number(selectedDistrict.center_lat)
                  : null
              }
              focusLng={
                selectedDistrict && Number.isFinite(Number(selectedDistrict.center_lng))
                  ? Number(selectedDistrict.center_lng)
                  : null
              }
              iconName={selectedCategory?.icon_name}
              markerColor={selectedCategory?.marker_color}
              onChange={(lat, lng) => {
                hasManualPinRef.current = true;
                setAutoGeocodeHint(null);
                setLatitude(lat);
                setLongitude(lng);
              }}
              onOutOfBounds={() =>
                showToast({
                  title: "Di luar wilayah Kabupaten Sidoarjo",
                  description:
                    "Titik usaha harus berada di dalam batas wilayah Kabupaten Sidoarjo.",
                  variant: "error",
                })
              }
            />
          </div>
        </div>
      </Card>

      {/* Bagian 4: Informasi Tambahan & NIB Privat (Opsional) */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Informasi Pelengkap (Opsional)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Jam buka, kisaran harga, dan tautan media sosial. Boleh dikosongkan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Hari & Jam Operasional Terstruktur */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3.5 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-900">
                Hari &amp; Jam Operasional
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setHoursDraft((prev) => ({
                      ...prev,
                      days: DAY_OPTIONS.map((d) => d.key),
                    }))
                  }
                  className="cursor-pointer rounded-full border border-[#059669]/25 bg-white px-2.5 py-0.5 text-xs font-semibold text-[#059669] hover:bg-[#ecfdf5]"
                >
                  Setiap Hari
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHoursDraft((prev) => ({
                      ...prev,
                      days: ["Sen", "Sel", "Rab", "Kam", "Jum"],
                    }))
                  }
                  className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Sen–Jum
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHoursDraft((prev) => ({
                      ...prev,
                      days: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
                    }))
                  }
                  className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Sen–Sab
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHoursDraft((prev) => ({ ...prev, days: [] }))
                  }
                  className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DAY_OPTIONS.map((d) => {
                const selected = hoursDraft.days.includes(d.key);
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() =>
                      setHoursDraft((prev) => ({
                        ...prev,
                        days: selected
                          ? prev.days.filter((k) => k !== d.key)
                          : DAY_OPTIONS.filter(
                              (opt) =>
                                prev.days.includes(opt.key) || opt.key === d.key
                            ).map((opt) => opt.key),
                      }))
                    }
                    className={`min-w-11 cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-[#059669] bg-[#059669] text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#059669]/40"
                    }`}
                  >
                    {d.key}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3 sm:items-end">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="biz-open-time"
                  className="text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  Jam Buka
                </label>
                <input
                  id="biz-open-time"
                  type="time"
                  disabled={hoursDraft.is24Hours}
                  value={hoursDraft.openTime}
                  onChange={(e) =>
                    setHoursDraft((prev) => ({ ...prev, openTime: e.target.value }))
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[var(--color-ink)] outline-none focus:border-[#059669] disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="biz-close-time"
                  className="text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  Jam Tutup
                </label>
                <input
                  id="biz-close-time"
                  type="time"
                  disabled={hoursDraft.is24Hours}
                  value={hoursDraft.closeTime}
                  onChange={(e) =>
                    setHoursDraft((prev) => ({
                      ...prev,
                      closeTime: e.target.value,
                    }))
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[var(--color-ink)] outline-none focus:border-[#059669] disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
                />
              </div>

              <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[var(--color-ink)] select-none">
                <input
                  type="checkbox"
                  checked={hoursDraft.is24Hours}
                  onChange={(e) =>
                    setHoursDraft((prev) => ({
                      ...prev,
                      is24Hours: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#059669]"
                />
                Buka 24 Jam
              </label>
            </div>

            <p className="text-xs text-[#065f46]">
              Tampilan publik:{" "}
              <strong className="font-semibold">
                {formatOperationalHours(hoursDraft) ?? "Tidak ditampilkan"}
              </strong>
            </p>
          </div>

          {/* Rentang Harga 2 Kolom Angka (Rupiah) */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3.5 md:col-span-2">
            <label className="block text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
              Rentang Harga Produk / Jasa (Rupiah)
            </label>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="biz-min-price"
                  className="text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  Harga Mulai (Minimal)
                </label>
                <div className="flex h-10 items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#059669]">
                  <span className="border-r border-slate-200 bg-[#ecfdf5] px-3 py-2 text-xs font-bold text-[#065f46]">
                    Rp
                  </span>
                  <input
                    id="biz-min-price"
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 15.000"
                    value={formatRupiahDigits(minPrice)}
                    onChange={(e) => setMinPrice(sanitizeDigits(e.target.value))}
                    className="h-full w-full px-3 text-xs font-semibold tabular-nums text-[var(--color-ink)] outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="biz-max-price"
                  className="text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  Harga Sampai (Maksimal)
                </label>
                <div className="flex h-10 items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#059669]">
                  <span className="border-r border-slate-200 bg-[#ecfdf5] px-3 py-2 text-xs font-bold text-[#065f46]">
                    Rp
                  </span>
                  <input
                    id="biz-max-price"
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 50.000"
                    value={formatRupiahDigits(maxPrice)}
                    onChange={(e) => setMaxPrice(sanitizeDigits(e.target.value))}
                    className="h-full w-full px-3 text-xs font-semibold tabular-nums text-[var(--color-ink)] outline-none sm:text-sm"
                  />
                </div>
              </div>
            </div>
            {minPrice && maxPrice && Number(maxPrice) < Number(minPrice) ? (
              <p className="text-xs font-medium text-rose-600">
                Harga maksimal harus lebih besar atau sama dengan harga minimal.
              </p>
            ) : (
              <p className="text-xs text-[#065f46]">
                Tampilan publik:{" "}
                <strong className="font-semibold">
                  {formatPriceRange(minPrice, maxPrice) ?? "Tidak ditampilkan"}
                </strong>
              </p>
            )}
          </div>

          <Input
            label="Tautan Instagram"
            placeholder="instagram.com/namausaha"
            inputMode="url"
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            error={fieldErrors.social_instagram?.[0]}
          />

          <Input
            label="Tautan Website / Katalog"
            placeholder="contohusaha.id"
            inputMode="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            error={fieldErrors.social_website?.[0]}
          />

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Layanan Acara yang Dapat Dilayani
            </label>
            <div className="flex flex-wrap gap-2">
              {SERVED_EVENT_OPTIONS.map((ev) => {
                const active = servedEvents.includes(ev);
                return (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => toggleEvent(ev)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                        : "border-slate-200 bg-white/70 text-[var(--color-ink-muted)] hover:bg-white"
                    }`}
                  >
                    {ev}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </Card>
      </div>

      <div data-step="3" className={step === 3 ? "space-y-4 sm:space-y-6" : "hidden"}>
      {/* Legalitas: NIB privat (opsional) */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Legalitas Usaha (Opsional)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Nomor dan berkas NIB hanya dipakai admin LPNU untuk verifikasi. Pengunjung peta tidak bisa melihatnya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Nomor NIB (Privat — Opsional)"
            inputMode="numeric"
            maxLength={13}
            pattern="[0-9]{13}"
            placeholder="13 digit angka Nomor Induk Berusaha"
            value={nibNumber}
            onChange={(e) =>
              setNibNumber(e.target.value.replace(/\D/g, "").slice(0, 13))
            }
            hint="Hanya angka (13 digit). Hanya dapat dilihat pemilik & Admin LPNU."
            error={fieldErrors["private_doc.nib_number"]?.[0]}
          />

          <div className="flex flex-col justify-end gap-1.5">
            <label className="text-sm font-semibold text-slate-900">
              Berkas NIB / Legalitas (PDF/JPG/PNG, Maks. 5 MB)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-600/40 hover:bg-emerald-50/40">
                {uploadingNib ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4 text-[var(--color-primary)]" />
                )}
                <span>
                  {uploadingNib ? "Mengunggah..." : "Pilih Berkas NIB"}
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={handleNibUpload}
                  disabled={uploadingNib}
                  className="hidden"
                />
              </label>
              {nibUploadedLabel && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {nibUploadedLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Bagian 3: Foto Usaha (1-3) */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-3">
          <div className="flex items-start gap-3">
            <div>
              <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                Foto Usaha (Wajib, 1–3 Foto)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                JPG, PNG, atau WebP, maksimal 2 MB per foto. Foto pertama dipakai sebagai sampul.
              </p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)]">
            {uploadingPhoto ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            <span>{uploadingPhoto ? "Mengunggah..." : "Unggah Foto"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoUpload}
              disabled={uploadingPhoto || photos.length >= 3}
              className="hidden"
            />
          </label>
        </div>

        {photos.length === 0 ? (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500 transition hover:border-emerald-600/40 hover:bg-emerald-50/40">
            <ImagePlus className="h-6 w-6 text-[#059669]" aria-hidden="true" />
            <span className="font-semibold text-slate-700">Belum ada foto</span>
            <span>Ketuk di sini untuk unggah minimal 1 foto usaha.</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoUpload}
              disabled={uploadingPhoto}
              className="hidden"
            />
          </label>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {photos.map((photo, idx) => (
              <div
                key={photo.storage_path}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="relative h-36 w-full bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.public_url}
                    alt={`Foto usaha ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-xs font-bold text-white">
                      Foto Utama
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                    Urutan #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Geser ke kiri"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, 1)}
                      disabled={idx === photos.length - 1}
                      aria-label="Geser ke kanan"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Hapus foto"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Bagian 6: Pengaturan Privasi & Persetujuan Pemrosesan Data (UU PDP) */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              Pengaturan Privasi &amp; Persetujuan Data (UU No. 27 Tahun 2022)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Anda mengontrol keterbukaan kontak dan memberi persetujuan resmi sebelum profil diverifikasi dan ditayangkan.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs sm:text-sm">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#f8fafc] p-3">
            <input
              type="checkbox"
              checked={showWhatsappPublic}
              onChange={(e) => setShowWhatsappPublic(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#059669]"
            />
            <span>
              <strong className="text-[var(--color-ink)]">
                Tampilkan nomor WhatsApp usaha di halaman publik
              </strong>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                Jika dinonaktifkan, nomor WhatsApp tetap tersimpan untuk keperluan Admin LPNU dan pengunjung hanya dapat menghubungi melalui Chat Internal.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#f8fafc] p-3">
            <input
              type="checkbox"
              checked={showEmployeePublic}
              onChange={(e) => setShowEmployeePublic(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#059669]"
            />
            <span>
              <strong className="text-[var(--color-ink)]">
                Izinkan rentang jumlah tenaga kerja ditampilkan pada statistik &amp; profil publik
              </strong>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-[var(--color-soft-tint)]/55 p-3">
            <input
              type="checkbox"
              checked={consentDataProcessing}
              onChange={(e) => setConsentDataProcessing(e.target.checked)}
              required={mode === "create"}
              className="mt-0.5 h-4 w-4 accent-[#059669]"
            />
            <span>
              <strong className="text-[var(--color-ink)]">
                Persetujuan Pemrosesan Data {mode === "create" ? "*" : ""}
              </strong>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                Saya menyatakan data usaha di atas benar dan menyetujui pemrosesannya oleh PCNU &amp; LPNU Kabupaten Sidoarjo sesuai{" "}
                <Link
                  href="/privasi"
                  target="_blank"
                  className="font-semibold text-[var(--color-primary)] underline"
                >
                  Kebijakan Privasi &amp; Tata Kelola Data
                </Link>
                .
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-[var(--color-soft-tint)]/55 p-3">
            <input
              type="checkbox"
              checked={consentPublicDisplay}
              onChange={(e) => setConsentPublicDisplay(e.target.checked)}
              required={mode === "create"}
              className="mt-0.5 h-4 w-4 accent-[#059669]"
            />
            <span>
              <strong className="text-[var(--color-ink)]">
                Persetujuan Publikasi Profil Usaha {mode === "create" ? "*" : ""}
              </strong>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                Saya menyetujui informasi profil usaha non-privat (tanpa dokumen NIB) ditayangkan di peta, direktori, dan kemitraan setelah diverifikasi Admin LPNU.
              </span>
            </span>
          </label>
        </div>
      </Card>
      </div>

      <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 -mx-1 flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 shadow-[0_-6px_20px_-12px_rgba(15,23,42,0.2)] backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:pb-4 sm:shadow-none sm:backdrop-blur-none lg:bottom-4">
        {step > 1 ? (
          <Button
            key="nav-prev"
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={goPrev}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali
          </Button>
        ) : (
          <Button
            key="nav-cancel"
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => router.push(backHref)}
          >
            Batal
          </Button>
        )}
        <span className="hidden text-xs font-medium tabular-nums text-slate-500 sm:inline">
          Langkah {step} dari {FORM_STEPS.length}
        </span>
        {step < FORM_STEPS.length ? (
          <Button
            key="nav-next"
            type="button"
            size="lg"
            className="flex-1 sm:flex-none"
            onClick={goNext}
          >
            Lanjut
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            key="nav-submit"
            type="submit"
            isLoading={submitting}
            disabled={uploadingPhoto || uploadingNib}
            size="lg"
            className="flex-1 sm:flex-none"
          >
            {mode === "create"
              ? "Kirim Pengajuan Usaha"
              : initialData?.status === "REVISION"
              ? "Simpan & Ajukan Ulang Verifikasi"
              : initialData?.status === "INACTIVE"
              ? "Simpan & Ajukan Aktivasi Ulang"
              : "Simpan Perubahan Usaha"}
          </Button>
        )}
      </div>
    </form>
  );
}
