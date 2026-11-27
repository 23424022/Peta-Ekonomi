"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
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
import { NU_AFFILIATION_LABELS } from "@/lib/utils";
import {
  SIDOARJO_LAT_MAX,
  SIDOARJO_LAT_MIN,
  SIDOARJO_LNG_MAX,
  SIDOARJO_LNG_MIN,
} from "@/lib/validations/business";
import type {
  BusinessStatus,
  Category,
  District,
  NuAffiliation,
  ServedEvent,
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
  const [districtId, setDistrictId] = React.useState(initialData?.district_id ?? "");
  const [villageId, setVillageId] = React.useState(initialData?.village_id ?? "");
  const [addressStreet, setAddressStreet] = React.useState(
    initialData?.address_street ?? ""
  );
  const [latitude, setLatitude] = React.useState<number | null>(
    initialData ? Number(initialData.latitude) : -7.4478
  );
  const [longitude, setLongitude] = React.useState<number | null>(
    initialData ? Number(initialData.longitude) : 112.7183
  );
  const [whatsappNumber, setWhatsappNumber] = React.useState(
    initialData?.whatsapp_number ?? ""
  );
  const [description, setDescription] = React.useState(
    initialData?.description ?? ""
  );
  const [nuAffiliation, setNuAffiliation] = React.useState<NuAffiliation>(
    initialData?.nu_affiliation ?? "WARGA_NU"
  );

  // Opsional
  const [operationalHours, setOperationalHours] = React.useState(
    initialData?.operational_hours ?? ""
  );
  const [priceRange, setPriceRange] = React.useState(
    initialData?.price_range ?? ""
  );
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
  const [nibNumber, setNibNumber] = React.useState("");
  const [nibDocPath, setNibDocPath] = React.useState<string | null>(null);
  const [nibUploadedLabel, setNibUploadedLabel] = React.useState<string | null>(
    initialData?.has_nib_doc ? "Dokumen NIB tersimpan aman (Privat)" : null
  );

  const [locatingUser, setLocatingUser] = React.useState(false);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [uploadingNib, setUploadingNib] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>(
    {}
  );
  const [formError, setFormError] = React.useState<string | null>(null);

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

  const selectedCategory = React.useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  const selectedDistrict = React.useMemo(
    () => districts.find((d) => d.id === districtId) ?? null,
    [districts, districtId]
  );

  const filteredVillages = React.useMemo(() => {
    if (!districtId) return [];
    return villages.filter((v) => v.district_id === districtId);
  }, [villages, districtId]);

  function handleDistrictChange(nextDistrictId: string) {
    setDistrictId(nextDistrictId);
    setVillageId("");
    const found = districts.find((d) => d.id === nextDistrictId);
    if (found && mode === "create") {
      setLatitude(Number(found.center_lat));
      setLongitude(Number(found.center_lng));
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

        const insideSidoarjo =
          lat >= SIDOARJO_LAT_MIN &&
          lat <= SIDOARJO_LAT_MAX &&
          lng >= SIDOARJO_LNG_MIN &&
          lng <= SIDOARJO_LNG_MAX;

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

        setLatitude(lat);
        setLongitude(lng);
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (
      latitude === null ||
      longitude === null ||
      latitude < SIDOARJO_LAT_MIN ||
      latitude > SIDOARJO_LAT_MAX ||
      longitude < SIDOARJO_LNG_MIN ||
      longitude > SIDOARJO_LNG_MAX
    ) {
      setFormError(
        "Koordinat peta wajib berada di dalam wilayah Kabupaten Sidoarjo."
      );
      return;
    }

    if (photos.length < 1) {
      setFormError("Unggah minimal 1 foto usaha (maksimal 3 foto).");
      return;
    }

    const socialLinks: Record<string, string> = {};
    if (instagramUrl.trim()) socialLinks.instagram = instagramUrl.trim();
    if (websiteUrl.trim()) socialLinks.website = websiteUrl.trim();

    const payload: Record<string, unknown> = {
      name: name.trim(),
      owner_name: ownerName.trim(),
      category_id: categoryId,
      district_id: districtId,
      village_id: villageId,
      address_street: addressStreet.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      whatsapp_number: whatsappNumber.trim(),
      description: description.trim(),
      nu_affiliation: nuAffiliation,
      operational_hours: operationalHours.trim() || null,
      price_range: priceRange.trim() || null,
      social_media_links: socialLinks,
      google_maps_url: initialData?.google_maps_url ?? null,
      served_events: servedEvents,
      photos: photos.map((p, idx) => ({
        ...p,
        sort_order: idx + 1,
      })),
    };

    if (nibNumber.trim() || nibDocPath) {
      payload.private_doc = {
        nib_number: nibNumber.trim() || null,
        nib_document_path: nibDocPath || null,
      };
    }

    if (mode === "edit" && initialData?.status === "REVISION") {
      payload.resubmit = true;
    }

    setSubmitting(true);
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

      const json = await res.json();
      if (!res.ok || !json.success) {
        setFieldErrors(json?.error?.details ?? {});
        setFormError(
          json?.error?.message ?? "Gagal menyimpan data pengajuan usaha."
        );
        showToast({
          title: "Pengajuan belum dapat disimpan",
          description:
            json?.error?.message ?? "Periksa kembali isian yang ditandai merah.",
          variant: "error",
        });
        return;
      }

      showToast({
        title:
          mode === "create"
            ? "Usaha berhasil didaftarkan"
            : "Perubahan usaha berhasil disimpan",
        description:
          mode === "create"
            ? "Pengajuan Anda berstatus Menunggu Verifikasi Admin LPNU."
            : "Data usaha telah diperbarui sesuai ketentuan moderasi.",
        variant: "success",
      });
      router.push(backHref);
      router.refresh();
    } catch {
      setFormError("Terjadi gangguan jaringan saat mengirim data.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
      {mode === "edit" && initialData && (
        <div className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Status Saat Ini:
            </span>
            <BusinessStatusBadge status={initialData.status} />
          </div>
          {initialData.status === "APPROVED" && (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 sm:text-xs">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              Mengubah nama, kategori, alamat, koordinat, WhatsApp, deskripsi, atau foto akan mengembalikan status ke Menunggu Verifikasi.
            </p>
          )}
        </div>
      )}

      {mode === "edit" &&
        initialData?.status === "REVISION" &&
        initialData.revision_note && (
          <div className="rounded-2xl border border-orange-300 bg-orange-50/95 p-3.5 text-xs text-orange-950 sm:p-4 sm:text-sm">
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-orange-600" />
              Catatan Revisi dari Admin LPNU:
            </p>
            <p className="mt-1">{initialData.revision_note}</p>
            <p className="mt-1.5 text-[11px] text-orange-800">
              Setelah diperbaiki, tombol simpan di bawah akan otomatis mengajukan ulang verifikasi.
            </p>
          </div>
        )}

      {formError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50/95 p-3.5 text-xs font-medium text-rose-800 sm:text-sm"
        >
          {formError}
        </div>
      )}

      {/* Bagian 1: Identitas Wajib */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 border-b border-slate-200/70 pb-3">
          <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
            1. Identitas Pokok Usaha (Wajib)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Informasi ini tampil pada peta publik Peta Perekonomian NU Sidoarjo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          <Input
            label="Nama Usaha *"
            placeholder="Contoh: Warung Soto Cak Har"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name?.[0]}
            required
          />

          <Input
            label="Nama Pemilik / Pengelola *"
            placeholder="Nama lengkap pemilik usaha"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            error={fieldErrors.owner_name?.[0]}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
              Kategori Usaha *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={masterLoading}
              required
              className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:h-11 sm:text-sm"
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
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-[var(--color-soft-tint)]/80 px-2.5 py-1.5 text-[11px] text-[var(--color-ink)]">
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
                  Ikon peta otomatis:{" "}
                  <strong className="text-[var(--color-primary)]">
                    {selectedCategory.name}
                  </strong>{" "}
                  (tampil otomatis di peta &amp; direktori)
                </span>
              </div>
            )}
          </div>

          <Input
            label="Nomor WhatsApp Usaha *"
            placeholder="Masukkan nomor WhatsApp aktif"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            hint="Nomor ini digunakan pengunjung untuk menghubungi usaha Anda."
            error={fieldErrors.whatsapp_number?.[0]}
            required
          />

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
              Afiliasi Komunitas NU *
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

          <div className="sm:col-span-2">
            <Textarea
              label="Deskripsi Singkat Usaha (Maks. 300 karakter) *"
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

      {/* Bagian 2: Lokasi & Peta Sidoarjo */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 border-b border-slate-200/70 pb-3">
          <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
            2. Lokasi Kabupaten Sidoarjo &amp; Titik Peta (Wajib)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Tempel tautan Google Maps untuk isi koordinat otomatis, atau klik/geser pin langsung pada peta di bawah.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
              Kecamatan (Kabupaten Sidoarjo) *
            </label>
            <select
              value={districtId}
              onChange={(e) => handleDistrictChange(e.target.value)}
              disabled={masterLoading}
              required
              className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:h-11 sm:text-sm"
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
              className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm"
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

          <div className="sm:col-span-2">
            <Input
              label="Alamat Jalan / Dusun / RT-RW *"
              placeholder="Contoh: Jl. Majapahit No. 45, RT 03/RW 02"
              value={addressStreet}
              onChange={(e) => setAddressStreet(e.target.value)}
              error={fieldErrors.address_street?.[0]}
              required
            />
          </div>

          <div className="sm:col-span-2 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                Titik Lokasi Usaha di Peta (Klik peta, geser pin, atau gunakan GPS)
              </span>
              <div className="flex flex-wrap items-center gap-2">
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
                <span className="rounded-lg bg-[var(--color-soft-tint)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--color-primary)]">
                  {latitude !== null && longitude !== null
                    ? `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
                    : "Belum ditentukan"}
                </span>
              </div>
            </div>

            <LocationPinPickerClient
              latitude={latitude}
              longitude={longitude}
              focusCenter={
                selectedDistrict
                  ? [
                      Number(selectedDistrict.center_lat),
                      Number(selectedDistrict.center_lng),
                    ]
                  : null
              }
              iconName={selectedCategory?.icon_name}
              markerColor={selectedCategory?.marker_color}
              onChange={(lat, lng) => {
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

      {/* Bagian 3: Foto Usaha (1-3) */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
              3. Foto Tempat / Produk Usaha (Wajib 1–3 Foto)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Format JPG, PNG, atau WebP maksimal 2 MB per foto. Foto pertama menjadi sampul utama di peta.
            </p>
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
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/40 p-6 text-center text-xs text-[var(--color-ink-muted)]">
            Belum ada foto diunggah. Minimal unggah 1 foto usaha.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {photos.map((photo, idx) => (
              <div
                key={photo.storage_path}
                className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/80"
              >
                <div className="relative h-36 w-full bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.public_url}
                    alt={`Foto usaha ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Foto Utama
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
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

      {/* Bagian 4: Informasi Tambahan & NIB Privat (Opsional) */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 border-b border-slate-200/70 pb-3">
          <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
            4. Informasi Pelengkap &amp; Dokumen NIB Privat (Opsional)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Nomor dan berkas NIB bersifat 100% rahasia untuk verifikasi Admin LPNU dan tidak pernah ditampilkan ke publik.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          <Input
            label="Jam Operasional"
            placeholder="Contoh: Senin - Sabtu, 08.00 - 21.00 WIB"
            value={operationalHours}
            onChange={(e) => setOperationalHours(e.target.value)}
          />

          <Input
            label="Rentang Harga"
            placeholder="Contoh: Rp 15.000 - Rp 45.000"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
          />

          <Input
            label="Tautan Instagram"
            placeholder="https://instagram.com/namausaha"
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
          />

          <Input
            label="Tautan Website / Katalog"
            placeholder="https://contohusaha.id"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
          />

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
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

          <Input
            label="Nomor NIB (Privat — Opsional)"
            placeholder="13 digit Nomor Induk Berusaha"
            value={nibNumber}
            onChange={(e) => setNibNumber(e.target.value)}
            hint="Hanya dapat dilihat oleh pemilik usaha dan Admin LPNU."
          />

          <div className="flex flex-col justify-end gap-1.5">
            <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
              Berkas NIB / Legalitas (PDF/JPG/PNG, Maks. 5 MB)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[var(--color-ink)] transition hover:bg-white">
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

      <div className="flex flex-wrap items-center justify-end gap-2.5 pb-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(backHref)}
        >
          Batal
        </Button>
        <Button type="submit" isLoading={submitting} size="lg">
          {mode === "create"
            ? "Kirim Pengajuan Usaha"
            : initialData?.status === "REVISION"
            ? "Simpan & Ajukan Ulang Verifikasi"
            : "Simpan Perubahan Usaha"}
        </Button>
      </div>
    </form>
  );
}
