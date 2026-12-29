import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { revalidatePublicBusinessData } from "@/lib/data/public-businesses";
import { geocodeSidoarjoAddress } from "@/lib/maps/geocode-address";
import type {
  BusinessScale,
  InstitutionalAffiliation,
  LegalStatus,
} from "@/types/database";

export type SitasnudaSyncMode = "mock" | "live" | "webhook" | "disabled";

export interface SitasnudaSyncConfig {
  enabled: boolean;
  mode: SitasnudaSyncMode;
  apiUrl: string;
  hasApiKey: boolean;
  reason?: string;
}

/**
 * Representasi fleksibel JSON mentah dari API SITASNUDA (nusidoarjo.org).
 * Sesuaikan pemetaan di `mapSitasnudaToLocal()` saat kontrak JSON asli tersedia.
 */
export interface SitasnudaRawRecord {
  id_usaha?: string | number | null;
  id_cabang?: string | number | null;
  namacabang?: string | null;
  jeniscabang?: string | null;
  badanhukum?: string | null;
  alamat_usaha?: string | null;
  lat_usaha?: number | string | null;
  long_usaha?: number | string | null;
  external_id?: string | number | null;
  id?: string | number | null;
  nama_usaha?: string | null;
  name?: string | null;
  nama_pemilik?: string | null;
  penanggung_jawab?: string | null;
  owner_name?: string | null;
  kecamatan?: string | null;
  district?: string | null;
  desa?: string | null;
  kelurahan?: string | null;
  village?: string | null;
  alamat?: string | null;
  address?: string | null;
  kategori?: string | null;
  category?: string | null;
  jenis?: string | null;
  npwp?: string | null;
  omzet?: number | string | null;
  omzet_estimasi?: number | string | null;
  deskripsi?: string | null;
  description?: string | null;
  kontak?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  afiliasi_kelembagaan?: string | null;
  nama_lembaga?: string | null;
  jam_operasional?: string | null;
  google_maps_url?: string | null;
}

export interface LookupDistrict {
  id: string;
  name: string;
  center_lat: number;
  center_lng: number;
}

export interface LookupVillage {
  id: string;
  district_id: string;
  name: string;
  type: string;
}

export interface LookupCategory {
  id: string;
  name: string;
  slug: string;
}

export interface SitasnudaLookups {
  districts: LookupDistrict[];
  villages: LookupVillage[];
  categories: LookupCategory[];
}

export interface MappedSitasnudaBusiness {
  external_id: string;
  name: string;
  owner_name: string;
  category_id: string;
  district_id: string;
  village_id: string;
  address_street: string;
  description: string;
  whatsapp_number: string;
  has_valid_whatsapp: boolean;
  show_whatsapp_public: boolean;
  latitude: number;
  longitude: number;
  has_valid_coords: boolean;
  needs_map_pin: boolean;
  operational_hours: string | null;
  google_maps_url: string | null;
  institutional_affiliation: InstitutionalAffiliation;
  institution_name: string | null;
  business_scale: BusinessScale | null;
  scale_basis: string | null;
  legal_statuses: LegalStatus[];
}

export interface SitasnudaSyncDetail {
  external_id: string;
  name: string;
  action: "inserted" | "updated" | "skipped";
  needs_map_pin: boolean;
  note?: string;
}

export interface SitasnudaSyncResult {
  enabled: boolean;
  mode: SitasnudaSyncMode;
  synced_at: string;
  message: string;
  inserted: number;
  updated: number;
  skipped: number;
  needs_pin: number;
  total_fetched: number;
  details: SitasnudaSyncDetail[];
}

export interface SitasnudaSyncStatus {
  enabled: boolean;
  mode: SitasnudaSyncMode;
  has_api_key: boolean;
  reason?: string;
  schema_ready: boolean;
  sitasnuda_count: number;
  needs_map_pin_count: number;
  last_synced_at: string | null;
}

export class SitasnudaSchemaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SitasnudaSchemaError";
  }
}

const SIDOARJO_BOUNDS = {
  minLat: -7.7,
  maxLat: -7.2,
  minLng: 112.35,
  maxLng: 112.95,
  defaultLat: -7.4478,
  defaultLng: 112.7183,
};

const WHATSAPP_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

/**
 * 4 data mock Badan Usaha NU Sidoarjo untuk pengujian aman saat SITASNUDA_USE_MOCK=true.
 * Mencakup kombinasi data berkoordinat lengkap & tanpa koordinat (needs_map_pin=true).
 */
const MOCK_SITASNUDA_RECORDS: SitasnudaRawRecord[] = [
  {
    external_id: "SITASNUDA-BU-001",
    nama_usaha: "BMT Nuansa Sejahtera PCNU Sidoarjo",
    penanggung_jawab: "Pengurus BMT PCNU Sidoarjo",
    kecamatan: "Sidoarjo",
    desa: "Sidoklumpuk",
    alamat: "Jl. Mojopahit No. 66, Sidoklumpuk, Sidoarjo",
    kategori: "Lembaga, Koperasi & BMT NU",
    deskripsi:
      "Layanan pembiayaan mikro syariah dan simpanan anggota warga Nahdliyin di lingkungan PCNU Kabupaten Sidoarjo.",
    whatsapp: "081234560011",
    latitude: null,
    longitude: null,
    afiliasi_kelembagaan: "KOPERASI_BMT",
    nama_lembaga: "PCNU Kabupaten Sidoarjo",
    jam_operasional: "Senin - Jumat, 08.00 - 15.00 WIB",
  },
  {
    external_id: "SITASNUDA-BU-002",
    nama_usaha: "Unit Usaha Air Minum Santri (AMDK) Al-Hidayah",
    penanggung_jawab: "Tim Kopontren Al-Hidayah",
    kecamatan: "Buduran",
    desa: "Siwalanpanji",
    alamat: "Jl. Siwalanpanji Raya No. 18, Buduran, Sidoarjo",
    kategori: "Kuliner & Minuman",
    deskripsi:
      "Produksi air minum dalam kemasan higienis milik koperasi pondok pesantren untuk kebutuhan jamaah, majelis, dan umum.",
    whatsapp: "085732100022",
    latitude: -7.4252,
    longitude: 112.7248,
    afiliasi_kelembagaan: "PESANTREN",
    nama_lembaga: "Kopontren Al-Hidayah",
    jam_operasional: "Senin - Sabtu, 07.30 - 16.30 WIB",
  },
  {
    external_id: "SITASNUDA-BU-003",
    nama_usaha: "Klinik Pratama MWC NU Waru",
    penanggung_jawab: "Pengelola Kesehatan MWC NU Waru",
    kecamatan: "Waru",
    desa: "Kepuhkiriman",
    alamat: "Jl. Raya Kepuhkiriman No. 12, Waru, Sidoarjo",
    kategori: "Kesehatan & Herbal",
    deskripsi:
      "Fasilitas layanan kesehatan tingkat pertama bagi warga NU dan masyarakat sekitar Kecamatan Waru.",
    whatsapp: "082144550033",
    latitude: null,
    longitude: null,
    afiliasi_kelembagaan: "LEMBAGA_NU",
    nama_lembaga: "MWC NU Waru",
    jam_operasional: "Setiap Hari, 07.00 - 21.00 WIB",
  },
  {
    external_id: "SITASNUDA-BU-004",
    nama_usaha: "Percetakan & Penerbitan Aswaja Krian",
    penanggung_jawab: "Unit Usaha LPNU MWC Krian",
    kecamatan: "Krian",
    desa: "Krian",
    alamat: "Jl. Imam Bonjol No. 45, Krian, Sidoarjo",
    kategori: "Jasa Percetakan & Kreatif",
    deskripsi:
      "Percetakan buku ke-NU-an, undangan, banner kegiatan banom, serta kebutuhan desain promosi UMKM lokal.",
    whatsapp: "0813-3210-4455",
    latitude: -7.4094,
    longitude: 112.5786,
    afiliasi_kelembagaan: "BADAN_OTONOM",
    nama_lembaga: "LPNU MWC Krian",
    jam_operasional: "Senin - Sabtu, 08.00 - 17.00 WIB",
  },
];

export function getSitasnudaSyncConfig(): SitasnudaSyncConfig {
  const useMock =
    process.env.SITASNUDA_USE_MOCK?.trim().toLowerCase() === "true";
  const apiUrl = process.env.SITASNUDA_API_URL?.trim() ?? "";
  const apiKey = process.env.SITASNUDA_API_KEY?.trim() ?? "";

  if (useMock) {
    return {
      enabled: true,
      mode: "mock",
      apiUrl,
      hasApiKey: Boolean(apiKey),
    };
  }

  if (apiUrl) {
    return {
      enabled: true,
      mode: "live",
      apiUrl,
      hasApiKey: Boolean(apiKey),
    };
  }

  return {
    enabled: false,
    mode: "disabled",
    apiUrl: "",
    hasApiKey: false,
    reason:
      "Integrasi SITASNUDA sedang nonaktif. Isi SITASNUDA_API_URL untuk koneksi live atau aktifkan SITASNUDA_USE_MOCK=true untuk mode uji coba.",
  };
}

/**
 * Mengambil data mentah dari SITASNUDA API atau dataset mock sesuai konfigurasi env.
 * Nilai API key hanya dibaca di server dan tidak pernah dikembalikan ke client.
 */
export async function fetchSitasnudaData(
  config: SitasnudaSyncConfig = getSitasnudaSyncConfig()
): Promise<SitasnudaRawRecord[]> {
  if (!config.enabled || config.mode === "disabled") {
    return [];
  }

  if (config.mode === "mock") {
    return MOCK_SITASNUDA_RECORDS;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(config.apiUrl);
  } catch {
    throw new Error("Format SITASNUDA_API_URL tidak valid.");
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error("SITASNUDA_API_URL harus menggunakan protokol http atau https.");
  }

  const apiKey = process.env.SITASNUDA_API_KEY?.trim() ?? "";
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
    headers["X-API-Key"] = apiKey;
  }

  const MAX_PAGES = 50;
  const collected: SitasnudaRawRecord[] = [];
  const visitedUrls = new Set<string>();
  let nextUrl: string | null = parsedUrl.toString();
  let pageCount = 0;

  while (nextUrl && pageCount < MAX_PAGES) {
    if (visitedUrls.has(nextUrl)) break;
    visitedUrls.add(nextUrl);
    pageCount += 1;

    const response = await fetch(nextUrl, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(
        `Gagal mengambil data dari SITASNUDA API (HTTP ${response.status}).`
      );
    }

    const payload = (await response.json()) as unknown;

    if (Array.isArray(payload)) {
      collected.push(...(payload as SitasnudaRawRecord[]));
      break;
    }

    if (payload && typeof payload === "object") {
      const obj = payload as Record<string, unknown>;
      let pageItems: SitasnudaRawRecord[] | null = null;
      for (const key of ["data", "items", "results"]) {
        if (Array.isArray(obj[key])) {
          pageItems = obj[key] as SitasnudaRawRecord[];
          break;
        }
      }

      if (!pageItems) {
        if (pageCount === 1) {
          throw new Error(
            "Respons SITASNUDA API tidak berisi array data yang dikenali (data/items/results)."
          );
        }
        break;
      }

      collected.push(...pageItems);
      if (pageItems.length === 0) break;

      const links =
        obj.links && typeof obj.links === "object"
          ? (obj.links as Record<string, unknown>)
          : null;
      const explicitNext =
        (typeof obj.next_page_url === "string" && obj.next_page_url.trim()) ||
        (links && typeof links.next === "string" && links.next.trim()) ||
        null;

      if (explicitNext) {
        try {
          const resolvedNext: URL = new URL(explicitNext, nextUrl);
          if (resolvedNext.origin === parsedUrl.origin) {
            nextUrl = resolvedNext.toString();
            continue;
          }
        } catch {
          // Abaikan URL pagination tidak valid
        }
      }

      const meta =
        obj.meta && typeof obj.meta === "object"
          ? (obj.meta as Record<string, unknown>)
          : null;
      const currentPage = Number(
        obj.current_page ?? obj.page ?? meta?.page ?? NaN
      );
      const lastPage = Number(
        obj.last_page ?? obj.total_pages ?? meta?.total_pages ?? NaN
      );
      if (
        Number.isFinite(currentPage) &&
        Number.isFinite(lastPage) &&
        currentPage < lastPage
      ) {
        const paged = new URL(parsedUrl.toString());
        paged.searchParams.set("page", String(currentPage + 1));
        nextUrl = paged.toString();
        continue;
      }

      nextUrl = null;
      continue;
    }

    if (pageCount === 1) {
      throw new Error(
        "Respons SITASNUDA API tidak berisi array data yang dikenali (data/items/results)."
      );
    }
    break;
  }

  return collected;
}

function normalizeRegionName(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/^(kec\.|kecamatan|desa|kel\.|kelurahan)\s+/gi, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeAddress(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clampCoord(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val) || val < min || val > max) return fallback;
  return Number(val.toFixed(7));
}

function parseFiniteNumber(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  return Number.isFinite(num) ? num : null;
}

function normalizeExternalWhatsapp(raw?: string | null): {
  value: string;
  isValid: boolean;
} {
  if (!raw) {
    return { value: "08110000000", isValid: false };
  }
  const cleaned = raw.replace(/[\s\-().]/g, "");
  let candidate = cleaned;
  if (candidate.startsWith("+62")) {
    candidate = `0${candidate.slice(3)}`;
  } else if (candidate.startsWith("62")) {
    candidate = `0${candidate.slice(2)}`;
  }
  if (WHATSAPP_REGEX.test(candidate)) {
    return { value: candidate, isValid: true };
  }
  return { value: "08110000000", isValid: false };
}

const VALID_AFFILIATIONS = new Set<InstitutionalAffiliation>([
  "WARGA_NAHDLIYIN",
  "PENGURUS_NU",
  "BADAN_OTONOM",
  "LEMBAGA_NU",
  "PESANTREN",
  "KOPERASI_BMT",
  "MITRA_NON_NU",
]);

function mapAffiliation(raw?: string | null): InstitutionalAffiliation {
  const upper = (raw ?? "").trim().toUpperCase();
  if (VALID_AFFILIATIONS.has(upper as InstitutionalAffiliation)) {
    return upper as InstitutionalAffiliation;
  }
  if (upper.includes("PESANTREN") || upper.includes("PONTREN")) return "PESANTREN";
  if (upper.includes("KOPERASI") || upper.includes("BMT")) return "KOPERASI_BMT";
  if (upper.includes("BANOM") || upper.includes("OTONOM")) return "BADAN_OTONOM";
  if (upper.includes("PENGURUS")) return "PENGURUS_NU";
  if (upper.includes("MITRA")) return "MITRA_NON_NU";
  return "LEMBAGA_NU";
}

function findDistrict(
  rawName: string,
  fallbackText: string,
  lat: number | null,
  lng: number | null,
  districts: LookupDistrict[]
): LookupDistrict | null {
  if (districts.length === 0) return null;
  const target = normalizeRegionName(rawName);
  if (target) {
    const exact = districts.find((d) => normalizeRegionName(d.name) === target);
    if (exact) return exact;
    const partial = districts.find((d) => {
      const dn = normalizeRegionName(d.name);
      return dn.includes(target) || target.includes(dn);
    });
    if (partial) return partial;
  }

  // Fallback 1: deteksi nama kecamatan dari gabungan nama usaha / alamat / cabang
  const normFallback = ` ${normalizeAddress(fallbackText)} `;
  if (normFallback.trim()) {
    const matchedByText = districts.find((d) => {
      const dn = normalizeRegionName(d.name);
      return dn.length >= 4 && normFallback.includes(` ${dn} `);
    });
    if (matchedByText) return matchedByText;
  }

  // Fallback 2: koordinat GPS valid -> pilih kecamatan terdekat
  if (lat !== null && lng !== null) {
    let best: LookupDistrict | null = null;
    let bestDist = Infinity;
    for (const d of districts) {
      const dist = (d.center_lat - lat) ** 2 + (d.center_lng - lng) ** 2;
      if (Number.isFinite(dist) && dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    if (best) return best;
  }

  return (
    districts.find((d) => normalizeRegionName(d.name) === "sidoarjo") ??
    districts[0]
  );
}

function findVillage(
  rawName: string,
  namacabang: string,
  addressText: string,
  districtId: string,
  villages: LookupVillage[]
): LookupVillage | null {
  const scoped = villages.filter((v) => v.district_id === districtId);
  if (scoped.length === 0) return null;

  const target = normalizeRegionName(rawName);
  if (target) {
    const exact = scoped.find((v) => normalizeRegionName(v.name) === target);
    if (exact) return exact;
    const partial = scoped.find((v) => {
      const vn = normalizeRegionName(v.name);
      return vn.includes(target) || target.includes(vn);
    });
    if (partial) return partial;
  }

  // Fallback 1: ekstrak nama desa/ranting dari namacabang (mis. "PRNU KEBONAGUNG" -> "Kebonagung")
  const branchClean = normalizeRegionName(
    namacabang.replace(/^(prnu|mwcnu|mwc\s+nu|pcnu|ranting|anak\s+ranting)\s+/gi, "")
  );
  if (branchClean.length >= 3) {
    const exactBranch = scoped.find(
      (v) => normalizeRegionName(v.name) === branchClean
    );
    if (exactBranch) return exactBranch;
    const partialBranch = scoped.find((v) => {
      const vn = normalizeRegionName(v.name);
      return vn.length >= 4 && (branchClean.includes(vn) || vn.includes(branchClean));
    });
    if (partialBranch) return partialBranch;
  }

  // Fallback 2: cari nama desa yang muncul sebagai kata utuh di dalam teks alamat
  const normAddr = ` ${normalizeAddress(addressText)} `;
  if (normAddr.trim()) {
    const byAddress = scoped
      .filter((v) => normalizeRegionName(v.name).length >= 4)
      .sort(
        (a, b) =>
          normalizeRegionName(b.name).length - normalizeRegionName(a.name).length
      )
      .find((v) => normAddr.includes(` ${normalizeRegionName(v.name)} `));
    if (byAddress) return byAddress;
  }

  return scoped[0];
}

function parseRupiahAmount(
  raw: number | string | null | undefined
): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 10_000 ? raw : null;
  }
  const cleaned = String(raw)
    .replace(/rp\.?/gi, "")
    .replace(/idr/gi, "")
    .replace(/\s+/g, "")
    .replace(/,00$/, "")
    .replace(/\./g, "")
    .replace(/,/g, ".");
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 10_000 ? num : null;
}

function inferScaleFromOmzet(omzet: number | null): BusinessScale | null {
  if (omzet === null) return null;
  if (omzet <= 2_000_000_000) return "MIKRO";
  if (omzet <= 15_000_000_000) return "KECIL";
  if (omzet <= 50_000_000_000) return "MENENGAH";
  return "BESAR";
}

function mapNpwpToLegalStatuses(npwp?: string | null): LegalStatus[] {
  const lower = (npwp ?? "").trim().toLowerCase();
  if (!lower || lower.startsWith("---") || lower.includes("pilih")) {
    return [];
  }
  if (
    lower.includes("belum") ||
    lower.includes("tidak") ||
    lower === "-" ||
    lower === "none"
  ) {
    return ["BELUM_ADA"];
  }
  return ["BADAN_HUKUM"];
}

function findCategory(
  rawName: string,
  businessName: string,
  categories: LookupCategory[]
): LookupCategory | null {
  if (categories.length === 0) return null;
  const bizLower = businessName.toLowerCase();
  const bySlug = (slug: string) => categories.find((c) => c.slug === slug);

  // Deteksi cerdas berdasarkan nama badan usaha SITASNUDA
  if (/\b(koperasi|bmt|kspps|kopontren)\b/.test(bizLower)) {
    const match = bySlug("lembaga-koperasi-nu");
    if (match) return match;
  }
  if (/\b(cookies|pentol|dapoer|dapur|warung|kopi|cafe|kafe|kuliner|bakery|roti|snack|katering)\b/.test(bizLower)) {
    const match = bySlug("kuliner-minuman");
    if (match) return match;
  }
  if (/\b(kos|kost|kontrakan|properti|bangunan|material)\b/.test(bizLower)) {
    const match = bySlug("bangunan-properti");
    if (match) return match;
  }
  if (/\b(klinik|apotek|herbal|rumah sakit|rsu|rsi|jamu)\b/.test(bizLower)) {
    const match = bySlug("kesehatan-herbal");
    if (match) return match;
  }
  if (/\b(madrasah|pesantren|sekolah|mts|smk|ma\b|mi\b|tpq|kursus|bimbel)\b/.test(bizLower)) {
    const match = bySlug("pendidikan-pelatihan");
    if (match) return match;
  }

  const target = rawName.toLowerCase().trim();
  if (target) {
    if (target === "perdagangan") {
      const match = bySlug("kelontong-sembako");
      if (match) return match;
    }
    if (target === "jasa") {
      const match = bySlug("jasa-profesional");
      if (match) return match;
    }
    if (target === "manufaktur") {
      const match = bySlug("industri-manufaktur");
      if (match) return match;
    }

    const exact = categories.find(
      (c) =>
        c.slug.toLowerCase() === target || c.name.toLowerCase() === target
    );
    if (exact) return exact;

    const words = target.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    const partial = categories.find((c) => {
      const cn = `${c.name} ${c.slug}`.toLowerCase();
      return (
        cn.includes(target) ||
        target.includes(c.name.toLowerCase()) ||
        words.some((w) => cn.includes(w))
      );
    });
    if (partial) return partial;
  }
  return bySlug("lembaga-koperasi-nu") ?? categories[0];
}

/**
 * Memetakan satu record mentah SITASNUDA menjadi struktur valid untuk `public.businesses`
 * yang patuh terhadap seluruh CHECK constraint & FK di database.
 */
export function mapSitasnudaToLocal(
  raw: SitasnudaRawRecord,
  lookups: SitasnudaLookups
): MappedSitasnudaBusiness | null {
  const externalIdRaw = raw.id_usaha ?? raw.external_id ?? raw.id;
  const externalId =
    externalIdRaw !== null && externalIdRaw !== undefined
      ? String(externalIdRaw).trim()
      : "";
  const rawName = (raw.nama_usaha ?? raw.name ?? "").trim();

  if (!externalId || rawName.length < 2) {
    return null;
  }

  const rawLat = parseFiniteNumber(raw.lat_usaha ?? raw.latitude);
  const rawLng = parseFiniteNumber(raw.long_usaha ?? raw.longitude);
  const hasValidCoords =
    rawLat !== null &&
    rawLng !== null &&
    rawLat >= SIDOARJO_BOUNDS.minLat &&
    rawLat <= SIDOARJO_BOUNDS.maxLat &&
    rawLng >= SIDOARJO_BOUNDS.minLng &&
    rawLng <= SIDOARJO_BOUNDS.maxLng;

  const rawAddress = (
    raw.alamat_usaha ??
    raw.alamat ??
    raw.address ??
    ""
  ).trim();
  const branchLabel = (raw.namacabang ?? raw.nama_lembaga ?? "").trim();

  const district = findDistrict(
    raw.kecamatan ?? raw.district ?? "",
    `${rawName} ${rawAddress} ${branchLabel}`,
    hasValidCoords ? rawLat : null,
    hasValidCoords ? rawLng : null,
    lookups.districts
  );
  if (!district) return null;

  const village = findVillage(
    raw.desa ?? raw.kelurahan ?? raw.village ?? "",
    branchLabel,
    rawAddress,
    district.id,
    lookups.villages
  );
  if (!village) return null;

  const category = findCategory(
    raw.kategori ?? raw.category ?? raw.jenis ?? "",
    rawName,
    lookups.categories
  );
  if (!category) return null;

  const latitude = hasValidCoords
    ? Number(rawLat.toFixed(7))
    : clampCoord(
        Number(district.center_lat),
        SIDOARJO_BOUNDS.minLat,
        SIDOARJO_BOUNDS.maxLat,
        SIDOARJO_BOUNDS.defaultLat
      );
  const longitude = hasValidCoords
    ? Number(rawLng.toFixed(7))
    : clampCoord(
        Number(district.center_lng),
        SIDOARJO_BOUNDS.minLng,
        SIDOARJO_BOUNDS.maxLng,
        SIDOARJO_BOUNDS.defaultLng
      );

  const rawOwner = (
    raw.nama_pemilik ??
    raw.penanggung_jawab ??
    raw.owner_name ??
    raw.namacabang ??
    ""
  ).trim();
  const ownerName = (
    rawOwner.length >= 2 ? rawOwner : "Pengelola Badan Usaha NU"
  ).slice(0, 100);

  const fallbackAddress = `Desa ${village.name}, Kec. ${district.name}, Sidoarjo`;
  const addressStreet = (
    rawAddress.length >= 5 ? rawAddress : fallbackAddress
  ).slice(0, 250);

  const institutionName = branchLabel ? branchLabel.slice(0, 120) : null;
  const rawJenisLabel = (raw.jenis ?? raw.kategori ?? "").trim();
  const autoDesc = `Unit usaha sektor ${rawJenisLabel || "ekonomi"} ${
    institutionName ? `(${institutionName}) ` : ""
  }di Kecamatan ${district.name}, Sidoarjo — terdata melalui SITASNUDA PCNU Sidoarjo.`;
  const rawDesc = (raw.deskripsi ?? raw.description ?? "").trim();
  const description = (rawDesc.length >= 1 ? rawDesc : autoDesc).slice(0, 300);

  const phone = normalizeExternalWhatsapp(
    raw.whatsapp ?? raw.kontak ?? raw.phone
  );

  const parsedOmzet = parseRupiahAmount(raw.omzet_estimasi ?? raw.omzet);
  const businessScale = inferScaleFromOmzet(parsedOmzet);
  const scaleBasis = businessScale
    ? "Estimasi omzet SITASNUDA (klasifikasi PP Nomor 7 Tahun 2021)"
    : null;
  const legalStatuses =
    raw.badanhukum !== undefined || raw.npwp !== undefined
      ? mapNpwpToLegalStatuses(raw.badanhukum ?? raw.npwp)
      : [];

  const institutionalAffiliation: InstitutionalAffiliation =
    /\b(koperasi|bmt|kspps|kopontren)\b/i.test(rawName)
      ? "KOPERASI_BMT"
      : raw.jeniscabang?.trim()
      ? "LEMBAGA_NU"
      : mapAffiliation(raw.afiliasi_kelembagaan);

  return {
    external_id: externalId,
    name: rawName.slice(0, 120),
    owner_name: ownerName,
    category_id: category.id,
    district_id: district.id,
    village_id: village.id,
    address_street: addressStreet,
    description,
    whatsapp_number: phone.value,
    has_valid_whatsapp: phone.isValid,
    show_whatsapp_public: phone.isValid,
    latitude,
    longitude,
    has_valid_coords: hasValidCoords,
    needs_map_pin: !hasValidCoords,
    operational_hours: raw.jam_operasional?.trim()
      ? raw.jam_operasional.trim().slice(0, 120)
      : null,
    google_maps_url: raw.google_maps_url?.trim() || null,
    institutional_affiliation: institutionalAffiliation,
    institution_name: institutionName,
    business_scale: businessScale,
    scale_basis: scaleBasis,
    legal_statuses: legalStatuses,
  };
}

/**
 * Mengambil ringkasan status integrasi SITASNUDA untuk Admin Dashboard.
 * Aman dipanggil meski migrasi 008 belum dijalankan di database live.
 */
export async function getSitasnudaSyncStatus(
  db: SupabaseClient
): Promise<SitasnudaSyncStatus> {
  const config = getSitasnudaSyncConfig();

  const { data, error } = await db
    .from("businesses")
    .select("source, needs_map_pin, last_synced_at")
    .or("source.eq.sitasnuda,needs_map_pin.eq.true");

  if (error) {
    if (isMissingExtendedSchemaError(error)) {
      return {
        enabled: config.enabled,
        mode: config.mode,
        has_api_key: config.hasApiKey,
        reason: config.reason,
        schema_ready: false,
        sitasnuda_count: 0,
        needs_map_pin_count: 0,
        last_synced_at: null,
      };
    }
    throw new Error("Gagal membaca status sinkronisasi SITASNUDA.");
  }

  let sitasnudaCount = 0;
  let needsPinCount = 0;
  let latestSync: string | null = null;

  for (const row of data ?? []) {
    if (row.source === "sitasnuda") {
      sitasnudaCount += 1;
      if (row.last_synced_at && (!latestSync || row.last_synced_at > latestSync)) {
        latestSync = String(row.last_synced_at);
      }
    }
    if (row.needs_map_pin === true) {
      needsPinCount += 1;
    }
  }

  return {
    enabled: config.enabled,
    mode: config.mode,
    has_api_key: config.hasApiKey,
    reason: config.reason,
    schema_ready: true,
    sitasnuda_count: sitasnudaCount,
    needs_map_pin_count: needsPinCount,
    last_synced_at: latestSync,
  };
}

/**
 * Menjalankan sinkronisasi satu arah dengan logika Safe Upsert:
 * - Insert data baru dengan `source = 'sitasnuda'` & `status = 'APPROVED'` (langsung tayang tanpa ACC manual; centroid + `needs_map_pin = true` bila koordinat kosong).
 * - Update data lama HANYA kolom teks pendataan & `last_synced_at`. Tidak pernah menimpa koordinat, foto, status verifikasi, atau chat.
 */
/**
 * Menentukan satu ID akun penanggung jawab awal (prioritas ADMIN aktif)
 * untuk proses sinkronisasi otomatis tanpa sesi login browser (Cron/Webhook).
 */
export async function resolveSystemSyncActorId(
  db: SupabaseClient
): Promise<string> {
  const { data: adminUser } = await db
    .from("users")
    .select("id")
    .eq("role", "ADMIN")
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (adminUser?.id) {
    return String(adminUser.id);
  }

  const { data: anyUser } = await db
    .from("users")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (anyUser?.id) {
    return String(anyUser.id);
  }

  throw new Error(
    "Belum ada akun pengguna di database untuk menjadi penanggung jawab awal data sync."
  );
}

/**
 * Inti Safe Upsert + Auto-Geocoding yang dipakai bersama oleh Admin Sync,
 * Vercel Cron terjadwal, maupun Webhook real-time dari SITASNUDA.
 */
async function upsertSitasnudaRecords({
  db,
  actorId,
  rawRecords,
  mode,
}: {
  db: SupabaseClient;
  actorId: string;
  rawRecords: SitasnudaRawRecord[];
  mode: SitasnudaSyncMode;
}): Promise<SitasnudaSyncResult> {
  const nowIso = new Date().toISOString();

  const { data: existingRows, error: existingErr } = await db
    .from("businesses")
    .select("id, external_id, address_street, needs_map_pin")
    .eq("source", "sitasnuda")
    .not("external_id", "is", null);

  if (existingErr) {
    if (isMissingExtendedSchemaError(existingErr)) {
      throw new SitasnudaSchemaError(
        "Kolom sinkronisasi SITASNUDA belum tersedia di database. Jalankan migrasi supabase/migrations/008_sitasnuda_external_sync.sql di Supabase SQL Editor terlebih dahulu."
      );
    }
    throw new Error("Gagal membaca data sinkronisasi existing dari database.");
  }

  const [districtsRes, villagesRes, categoriesRes] = await Promise.all([
    db.from("districts").select("id, name, center_lat, center_lng"),
    db.from("villages").select("id, district_id, name, type"),
    db.from("categories").select("id, name, slug").eq("is_active", true),
  ]);

  if (districtsRes.error || villagesRes.error || categoriesRes.error) {
    throw new Error("Gagal memuat master wilayah/kategori untuk pemetaan sync.");
  }

  const lookups: SitasnudaLookups = {
    districts: (districtsRes.data ?? []).map((d) => ({
      id: String(d.id),
      name: String(d.name),
      center_lat: Number(d.center_lat),
      center_lng: Number(d.center_lng),
    })),
    villages: (villagesRes.data ?? []).map((v) => ({
      id: String(v.id),
      district_id: String(v.district_id),
      name: String(v.name),
      type: String(v.type),
    })),
    categories: (categoriesRes.data ?? []).map((c) => ({
      id: String(c.id),
      name: String(c.name),
      slug: String(c.slug),
    })),
  };

  const existingByExternalId = new Map<
    string,
    { id: string; address_street: string; needs_map_pin: boolean }
  >();
  for (const row of existingRows ?? []) {
    if (row.external_id) {
      existingByExternalId.set(String(row.external_id), {
        id: String(row.id),
        address_street: String(row.address_street ?? ""),
        needs_map_pin: Boolean(row.needs_map_pin),
      });
    }
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let needsPin = 0;
  let geocodeCalls = 0;
  const details: SitasnudaSyncDetail[] = [];

  for (const raw of rawRecords) {
    const mapped = mapSitasnudaToLocal(raw, lookups);
    if (!mapped) {
      skipped += 1;
      details.push({
        external_id: String(raw.external_id ?? raw.id ?? "-"),
        name: String(raw.nama_usaha ?? raw.name ?? "(Tanpa Nama)"),
        action: "skipped",
        needs_map_pin: false,
        note: "ID eksternal atau nama usaha tidak valid.",
      });
      continue;
    }

    const existing = existingByExternalId.get(mapped.external_id);

    if (!existing) {
      let targetLat = mapped.latitude;
      let targetLng = mapped.longitude;
      let targetNeedsPin = mapped.needs_map_pin;
      let insertNote = "Berhasil ditambahkan & langsung tayang di peta publik.";

      if (!mapped.has_valid_coords) {
        const matchedDistrict = lookups.districts.find(
          (d) => d.id === mapped.district_id
        );
        const matchedVillage = lookups.villages.find(
          (v) => v.id === mapped.village_id
        );

        if (geocodeCalls > 0) {
          await new Promise((resolve) => setTimeout(resolve, 1050));
        }
        geocodeCalls += 1;

        const geo = await geocodeSidoarjoAddress({
          address: mapped.address_street,
          village: matchedVillage?.name,
          district: matchedDistrict?.name,
        });

        if (geo.ok) {
          targetLat = geo.latitude;
          targetLng = geo.longitude;
          if (geo.precision === "address") {
            targetNeedsPin = false;
            insertNote = "Koordinat otomatis ditemukan dari alamat SITASNUDA.";
          } else {
            targetNeedsPin = true;
            insertNote =
              "Titik otomatis di area desa (perkiraan) — tinjau pin peta bila perlu.";
          }
        } else {
          targetNeedsPin = true;
          insertNote =
            "Alamat belum ditemukan otomatis — memakai titik kecamatan & ditandai Perlu Pin Peta.";
        }
      }

      const insertPayload: Record<string, unknown> = {
        owner_id: actorId,
        source: "sitasnuda",
        external_id: mapped.external_id,
        last_synced_at: nowIso,
        needs_map_pin: targetNeedsPin,
        status: "APPROVED",
        verified_at: nowIso,
        nu_affiliation: "WARGA_NU",
        regency: "Kabupaten Sidoarjo",
        name: mapped.name,
        owner_name: mapped.owner_name,
        category_id: mapped.category_id,
        district_id: mapped.district_id,
        village_id: mapped.village_id,
        address_street: mapped.address_street,
        latitude: targetLat,
        longitude: targetLng,
        whatsapp_number: mapped.whatsapp_number,
        description: mapped.description,
        operational_hours: mapped.operational_hours,
        google_maps_url: mapped.google_maps_url,
        institutional_affiliation: mapped.institutional_affiliation,
        institution_name: mapped.institution_name,
        show_whatsapp_public: mapped.show_whatsapp_public,
        ...(mapped.business_scale ? { business_scale: mapped.business_scale } : {}),
        ...(mapped.scale_basis ? { scale_basis: mapped.scale_basis } : {}),
        ...(mapped.legal_statuses.length > 0
          ? { legal_statuses: mapped.legal_statuses }
          : {}),
      };

      let { error: insertErr } = await db
        .from("businesses")
        .insert(insertPayload);

      // Kompatibilitas bila migrasi 006 (kolom LPNU tambahan) belum dijalankan
      if (insertErr && isMissingExtendedSchemaError(insertErr)) {
        const baseInsertPayload = { ...insertPayload };
        delete baseInsertPayload.institutional_affiliation;
        delete baseInsertPayload.institution_name;
        delete baseInsertPayload.show_whatsapp_public;
        delete baseInsertPayload.business_scale;
        delete baseInsertPayload.scale_basis;
        delete baseInsertPayload.legal_statuses;
        const retryRes = await db.from("businesses").insert(baseInsertPayload);
        insertErr = retryRes.error;
      }

      if (insertErr) {
        skipped += 1;
        details.push({
          external_id: mapped.external_id,
          name: mapped.name,
          action: "skipped",
          needs_map_pin: targetNeedsPin,
          note: insertErr.message,
        });
        continue;
      }

      inserted += 1;
      if (targetNeedsPin) needsPin += 1;
      details.push({
        external_id: mapped.external_id,
        name: mapped.name,
        action: "inserted",
        needs_map_pin: targetNeedsPin,
        note: insertNote,
      });
    } else {
      const addressChanged =
        normalizeAddress(existing.address_street) !==
        normalizeAddress(mapped.address_street);
      const nextNeedsPin = addressChanged ? true : existing.needs_map_pin;

      // Safe Update: HANYA kolom teks pendataan & metadata sync.
      // JANGAN menimpa latitude, longitude, google_maps_url, status, verified_at, foto, atau chat.
      const updatePayload: Record<string, unknown> = {
        name: mapped.name,
        owner_name: mapped.owner_name,
        category_id: mapped.category_id,
        district_id: mapped.district_id,
        village_id: mapped.village_id,
        address_street: mapped.address_street,
        description: mapped.description,
        operational_hours: mapped.operational_hours,
        last_synced_at: nowIso,
        needs_map_pin: nextNeedsPin,
      };
      if (mapped.has_valid_whatsapp) {
        updatePayload.whatsapp_number = mapped.whatsapp_number;
      }
      if (mapped.institution_name) {
        updatePayload.institution_name = mapped.institution_name;
      }
      if (mapped.business_scale) {
        updatePayload.business_scale = mapped.business_scale;
      }
      if (mapped.scale_basis) {
        updatePayload.scale_basis = mapped.scale_basis;
      }
      if (mapped.legal_statuses.length > 0) {
        updatePayload.legal_statuses = mapped.legal_statuses;
      }

      let { error: updateErr } = await db
        .from("businesses")
        .update(updatePayload)
        .eq("id", existing.id);

      if (updateErr && isMissingExtendedSchemaError(updateErr)) {
        const baseUpdatePayload = { ...updatePayload };
        delete baseUpdatePayload.institution_name;
        delete baseUpdatePayload.business_scale;
        delete baseUpdatePayload.scale_basis;
        delete baseUpdatePayload.legal_statuses;
        const retryRes = await db
          .from("businesses")
          .update(baseUpdatePayload)
          .eq("id", existing.id);
        updateErr = retryRes.error;
      }

      if (updateErr) {
        skipped += 1;
        details.push({
          external_id: mapped.external_id,
          name: mapped.name,
          action: "skipped",
          needs_map_pin: nextNeedsPin,
          note: updateErr.message,
        });
        continue;
      }

      updated += 1;
      if (nextNeedsPin) needsPin += 1;
      details.push({
        external_id: mapped.external_id,
        name: mapped.name,
        action: "updated",
        needs_map_pin: nextNeedsPin,
        note: addressChanged
          ? "Alamat berubah — ditandai Perlu Pin Peta untuk ditinjau admin."
          : "Data teks diperbarui tanpa mengubah koordinat, foto, atau status.",
      });
    }
  }

  try {
    await db.from("activity_logs").insert({
      actor_id: actorId,
      action: "SYNC_SITASNUDA",
      entity_type: "external_sync",
      metadata: {
        mode,
        inserted,
        updated,
        skipped,
        needs_pin: needsPin,
        total_fetched: rawRecords.length,
      },
    });
  } catch {
    // Audit log bersifat best-effort agar sync tidak gagal
  }

  if (inserted > 0 || updated > 0) {
    revalidatePublicBusinessData();
  }

  const summaryPrefix =
    mode === "mock"
      ? "Sinkronisasi mode uji coba (mock) selesai"
      : mode === "webhook"
      ? "Webhook SITASNUDA diproses"
      : "Sinkronisasi SITASNUDA selesai";

  return {
    enabled: true,
    mode,
    synced_at: nowIso,
    message: `${summaryPrefix}: ${inserted} ditambah, ${updated} diperbarui, ${skipped} dilewati.`,
    inserted,
    updated,
    skipped,
    needs_pin: needsPin,
    total_fetched: rawRecords.length,
    details,
  };
}

/**
 * Menjalankan sinkronisasi satu arah (mode pull: Admin Sync / Vercel Cron).
 */
export async function syncSitasnudaBusinesses({
  db,
  actorId,
}: {
  db: SupabaseClient;
  actorId: string;
}): Promise<SitasnudaSyncResult> {
  const config = getSitasnudaSyncConfig();
  const nowIso = new Date().toISOString();

  if (!config.enabled || config.mode === "disabled") {
    return {
      enabled: false,
      mode: "disabled",
      synced_at: nowIso,
      message:
        config.reason ??
        "Integrasi SITASNUDA sedang nonaktif. Tidak ada data yang diubah.",
      inserted: 0,
      updated: 0,
      skipped: 0,
      needs_pin: 0,
      total_fetched: 0,
      details: [],
    };
  }

  const rawRecords = await fetchSitasnudaData(config);
  return upsertSitasnudaRecords({
    db,
    actorId,
    rawRecords,
    mode: config.mode,
  });
}

/**
 * Memproses payload push real-time dari endpoint webhook SITASNUDA.
 */
export async function syncSitasnudaWebhookPayload({
  db,
  actorId,
  records,
}: {
  db: SupabaseClient;
  actorId: string;
  records: SitasnudaRawRecord[];
}): Promise<SitasnudaSyncResult> {
  return upsertSitasnudaRecords({
    db,
    actorId,
    rawRecords: records,
    mode: "webhook",
  });
}
