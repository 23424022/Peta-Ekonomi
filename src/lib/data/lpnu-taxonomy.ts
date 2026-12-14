import type {
  BusinessReportType,
  BusinessScale,
  EmployeeCountRange,
  InstitutionalAffiliation,
  LegalStatus,
  ManagerRole,
  PartnershipNeed,
  TargetMarket,
} from "@/types/database";

export interface TaxonomyOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

/**
 * Klasifikasi skala usaha sesuai PP Nomor 7 Tahun 2021 tentang Kemudahan,
 * Pelindungan, dan Pemberdayaan Koperasi dan UMKM, ditambah kategori Rintisan/Startup.
 */
export const BUSINESS_SCALE_OPTIONS: Array<TaxonomyOption<BusinessScale>> = [
  {
    value: "MIKRO",
    label: "Usaha Mikro",
    description: "Modal usaha s.d. Rp1 miliar atau penjualan tahunan s.d. Rp2 miliar (PP 7/2021).",
  },
  {
    value: "KECIL",
    label: "Usaha Kecil",
    description: "Modal > Rp1–5 miliar atau penjualan tahunan > Rp2–15 miliar (PP 7/2021).",
  },
  {
    value: "MENENGAH",
    label: "Usaha Menengah",
    description: "Modal > Rp5–10 miliar atau penjualan tahunan > Rp15–50 miliar (PP 7/2021).",
  },
  {
    value: "BESAR",
    label: "Usaha Besar",
    description: "Modal usaha > Rp10 miliar atau penjualan tahunan > Rp50 miliar.",
  },
  {
    value: "STARTUP",
    label: "Rintisan / Startup",
    description: "Usaha rintisan tahap awal berbasis inovasi, digital, atau model bisnis baru.",
  },
];

export const BUSINESS_SCALE_LABELS: Record<BusinessScale, string> = Object.fromEntries(
  BUSINESS_SCALE_OPTIONS.map((o) => [o.value, o.label])
) as Record<BusinessScale, string>;

export const SCALE_BASIS_OPTIONS: string[] = [
  "Klasifikasi mandiri berdasarkan modal usaha (PP Nomor 7 Tahun 2021)",
  "Klasifikasi mandiri berdasarkan omzet / hasil penjualan tahunan (PP Nomor 7 Tahun 2021)",
  "Kategori usaha rintisan / tahap pengembangan awal",
  "Data kelembagaan / unit usaha pesantren atau koperasi",
];

/**
 * Pemisahan afiliasi kelembagaan dari atribut pemilik dan pengelola agar
 * tidak menimbulkan klaim afiliasi kelembagaan yang keliru.
 */
export const INSTITUTIONAL_AFFILIATION_OPTIONS: Array<
  TaxonomyOption<InstitutionalAffiliation>
> = [
  {
    value: "WARGA_NAHDLIYIN",
    label: "Warga Nahdliyin",
    description: "Pelaku usaha perorangan/keluarga warga NU.",
  },
  {
    value: "PENGURUS_NU",
    label: "Pengurus NU",
    description: "Pelaku usaha yang aktif sebagai pengurus PCNU/MWC/Ranting NU.",
  },
  {
    value: "BADAN_OTONOM",
    label: "Badan Otonom (Banom NU)",
    description: "Unit usaha milik Muslimat, Fatayat, GP Ansor, IPNU/IPPNU, PMII, dll.",
  },
  {
    value: "LEMBAGA_NU",
    label: "Lembaga NU",
    description: "Unit ekonomi di bawah lembaga PCNU/LPNU/LPPNU/LKKNU dan sejenisnya.",
  },
  {
    value: "PESANTREN",
    label: "Badan Usaha Pesantren",
    description: "Unit usaha milik atau dikelola oleh pondok pesantren di Sidoarjo.",
  },
  {
    value: "KOPERASI_BMT",
    label: "Koperasi / BMT NU",
    description: "Koperasi warga NU, Kopontren, BMT, atau LKM berbasis syariah.",
  },
  {
    value: "MITRA_NON_NU",
    label: "Mitra Non-NU",
    description: "Mitra ekosistem perekonomian warga NU di Kabupaten Sidoarjo.",
  },
];

export const INSTITUTIONAL_AFFILIATION_LABELS: Record<
  InstitutionalAffiliation,
  string
> = Object.fromEntries(
  INSTITUTIONAL_AFFILIATION_OPTIONS.map((o) => [o.value, o.label])
) as Record<InstitutionalAffiliation, string>;

export const MANAGER_ROLE_OPTIONS: Array<TaxonomyOption<ManagerRole>> = [
  { value: "PEMILIK_LANGSUNG", label: "Pemilik Langsung" },
  { value: "PENGELOLA", label: "Pengelola / Manajer Operasional" },
  { value: "PENGURUS_LEMBAGA", label: "Pengurus Lembaga / Pesantren / Koperasi" },
];

export const MANAGER_ROLE_LABELS: Record<ManagerRole, string> = Object.fromEntries(
  MANAGER_ROLE_OPTIONS.map((o) => [o.value, o.label])
) as Record<ManagerRole, string>;

export const TARGET_MARKET_OPTIONS: Array<TaxonomyOption<TargetMarket>> = [
  { value: "LOKAL_DESA", label: "Lokal Desa / Kecamatan" },
  { value: "KABUPATEN_SIDOARJO", label: "Kabupaten Sidoarjo" },
  { value: "JAWA_TIMUR", label: "Jawa Timur & Sekitarnya" },
  { value: "NASIONAL", label: "Nasional" },
  { value: "EKSPOR", label: "Ekspor / Internasional" },
];

export const TARGET_MARKET_LABELS: Record<TargetMarket, string> = Object.fromEntries(
  TARGET_MARKET_OPTIONS.map((o) => [o.value, o.label])
) as Record<TargetMarket, string>;

export const EMPLOYEE_COUNT_RANGE_OPTIONS: Array<
  TaxonomyOption<EmployeeCountRange>
> = [
  { value: "1_4", label: "1–4 orang" },
  { value: "5_19", label: "5–19 orang" },
  { value: "20_99", label: "20–99 orang" },
  { value: "100_PLUS", label: "100+ orang" },
];

export const EMPLOYEE_COUNT_RANGE_LABELS: Record<EmployeeCountRange, string> =
  Object.fromEntries(
    EMPLOYEE_COUNT_RANGE_OPTIONS.map((o) => [o.value, o.label])
  ) as Record<EmployeeCountRange, string>;

export const LEGAL_STATUS_OPTIONS: Array<TaxonomyOption<LegalStatus>> = [
  { value: "NIB", label: "Memiliki NIB" },
  { value: "PIRT", label: "PIRT / Izin Edar Pangan" },
  { value: "HALAL", label: "Sertifikat Halal" },
  { value: "BPOM", label: "Izin Edar BPOM" },
  { value: "BADAN_HUKUM", label: "Berbadan Hukum (PT/CV/Koperasi/Yayasan)" },
  { value: "BELUM_ADA", label: "Belum Memiliki Legalitas Formal" },
];

export const LEGAL_STATUS_LABELS: Record<LegalStatus, string> = Object.fromEntries(
  LEGAL_STATUS_OPTIONS.map((o) => [o.value, o.label])
) as Record<LegalStatus, string>;

export const PARTNERSHIP_NEED_OPTIONS: Array<TaxonomyOption<PartnershipNeed>> = [
  { value: "BAHAN_BAKU", label: "Kebutuhan Bahan Baku" },
  { value: "PEMASOK", label: "Pencarian Pemasok (Supplier)" },
  { value: "DISTRIBUTOR", label: "Peluang Distributor / Reseller" },
  { value: "TENAGA_KERJA", label: "Kebutuhan Tenaga Kerja" },
  { value: "PELATIHAN", label: "Pelatihan & Pendampingan Usaha" },
  { value: "PEMBIAYAAN", label: "Akses Pembiayaan / Modal Syariah" },
  { value: "PEMASARAN_DIGITAL", label: "Pemasaran Digital & Kemasan" },
  { value: "CALON_MITRA", label: "Kemitraan Antarusaha / B2B" },
];

export const PARTNERSHIP_NEED_LABELS: Record<PartnershipNeed, string> =
  Object.fromEntries(
    PARTNERSHIP_NEED_OPTIONS.map((o) => [o.value, o.label])
  ) as Record<PartnershipNeed, string>;

export const REPORT_TYPE_OPTIONS: Array<TaxonomyOption<BusinessReportType>> = [
  { value: "TUTUP", label: "Usaha Sudah Tutup" },
  { value: "PINDAH", label: "Alamat Usaha Pindah Lokasi" },
  { value: "TIDAK_AKTIF", label: "Usaha Sedang Tidak Aktif" },
  { value: "KOREKSI_DATA", label: "Koreksi Informasi / Kontak" },
  { value: "DUPLIKAT", label: "Terindikasi Data Duplikat" },
];

export const REPORT_TYPE_LABELS: Record<BusinessReportType, string> =
  Object.fromEntries(
    REPORT_TYPE_OPTIONS.map((o) => [o.value, o.label])
  ) as Record<BusinessReportType, string>;

/**
 * Daftar subkategori baku untuk setiap slug kategori (baik 11 slug existing
 * maupun 5 slug pelengkap 14 sektor LPNU).
 */
export const LPNU_SUBCATEGORIES_BY_SLUG: Record<string, string[]> = {
  "kuliner-minuman": [
    "Warung & Rumah Makan",
    "Kafe & Kopi",
    "Jajanan & Kue Tradisional",
    "Produk Makanan & Minuman Kemasan",
    "Minuman Herbal & Segar",
  ],
  "katering-acara": [
    "Katering Harian & Keluarga",
    "Katering Pengajian & Haul",
    "Nasi Kotak & Tumpeng",
    "Sewa Tenda & Perlengkapan Acara",
    "Dekorasi & Dokumentasi",
  ],
  "busana-konveksi": [
    "Konveksi Seragam & Atribut NU",
    "Busana Muslim & Sarung",
    "Bordir & Sablon",
    "Jahit & Permak",
    "Kerajinan Kulit, Tas & Sepatu",
  ],
  "kelontong-sembako": [
    "Toko Kelontong & Warung Sembako",
    "Grosir & Agen Sembako",
    "Minimarket & Toko Koperasi",
    "Air Minum Isi Ulang & Gas LPG",
    "Alat Tulis & Kebutuhan Harian",
  ],
  "percetakan-kreatif": [
    "Percetakan Banner & Undangan",
    "Desain Grafis & Kemasan",
    "Foto, Video & Konten Digital",
    "Pengembangan Perangkat Lunak & Web",
    "Pemasaran Digital",
  ],
  "bengkel-otomotif": [
    "Bengkel Motor & Servis Berkala",
    "Bengkel Mobil & AC",
    "Toko Suku Cadang & Ban",
    "Cuci Motor & Mobil",
    "Layanan Elektronik & Listrik",
  ],
  "pendidikan-pelatihan": [
    "Madrasah & Sekolah Ma'arif",
    "Pondok Pesantren & TPQ/Madin",
    "Perguruan Tinggi NU",
    "Kursus & Bimbingan Belajar",
    "Pelatihan Vokasi & Keterampilan",
  ],
  "kesehatan-herbal": [
    "Rumah Sakit & Klinik NU",
    "Apotek & Toko Obat",
    "Praktik Bidan / Perawat / Dokter",
    "Jamu, Herbal & Thibbun Nabawi",
    "Terapi & Kebugaran",
  ],
  "bangunan-properti": [
    "Toko Bahan Bangunan & Material",
    "Kontraktor & Jasa Tukang",
    "Renovasi & Interior",
    "Properti & Kos/Hunian",
    "Bengkel Las & Konstruksi Baja",
  ],
  "pertanian-perikanan": [
    "Budidaya Padi & Palawija",
    "Hortikultura & Hidroponik",
    "Peternakan Sapi, Kambing & Unggas",
    "Saprotan, Pupuk & Pakan",
    "Pasca Panen & Hasil Tani",
  ],
  "lembaga-koperasi-nu": [
    "KSPPS & BMT NU",
    "Koperasi Pondok Pesantren",
    "Unit Usaha MWC / Ranting NU",
    "Layanan ZISWAF & Filantropi",
    "Lembaga Layanan Masyarakat NU",
  ],
  "perikanan-kelautan": [
    "Tambak Bandeng & Udang Sidoarjo",
    "Budidaya Lele, Nila & Patin",
    "Pengolahan Ikan (Asap, Bandeng Presto, Kerupuk)",
    "Pemasaran Hasil Perikanan",
    "Pakan & Benih Perikanan",
  ],
  "industri-manufaktur": [
    "Industri Makanan & Minuman Kemasan",
    "Industri Rumahan / Home Industry",
    "Pengolahan Barang & Kemasan",
    "Manufaktur Komponen & Peralatan",
    "Maklon Produksi UMKM",
  ],
  "jasa-profesional": [
    "Konsultan Bisnis & Pendampingan UMKM",
    "Akuntansi, Pajak & Keuangan",
    "Bantuan Hukum & Notaris",
    "Jasa Laundry & Kebersihan",
    "Layanan Perawatan & Jasa Harian",
  ],
  "transportasi-logistik": [
    "Angkutan Barang & Sewa Pick-up/Truk",
    "Ekspedisi & Kurir Lokal",
    "Pergudangan & Distribusi",
    "Travel, Carter & Transportasi Ziarah",
    "Jasa Pindahan",
  ],
  "pariwisata-hospitality": [
    "Wisata Religi & Ziarah Wali",
    "Wisata Edukasi & Kampung Tematik",
    "Hotel, Penginapan & Homestay",
    "Biro Perjalanan Haji & Umrah",
    "Oleh-Oleh Khas Sidoarjo",
  ],
};

export function getSubcategoriesForCategory(
  slug?: string | null,
  dbSubcategories?: string[] | null
): string[] {
  if (Array.isArray(dbSubcategories) && dbSubcategories.length > 0) {
    return dbSubcategories;
  }
  if (!slug) return [];
  return LPNU_SUBCATEGORIES_BY_SLUG[slug] ?? [];
}

/**
 * Mendeteksi error kolom/tabel Migrasi 006 yang belum tersedia pada database live
 * agar endpoint publik & formulir tetap berjalan tanpa crash (backward compatibility).
 */
export function isMissingExtendedSchemaError(
  err?: { code?: string | null; message?: string | null } | null
): boolean {
  if (!err) return false;
  const code = (err.code ?? "").toUpperCase();
  const msg = (err.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "42P01" ||
    code === "PGRST204" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the") ||
    msg.includes("schema cache")
  );
}

export interface DuplicateCandidateInput {
  id: string;
  name: string;
  district_id: string;
  latitude: number;
  longitude: number;
}

export interface PotentialDuplicateHint {
  id: string;
  name: string;
  reason: string;
}

function normalizeBusinessName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(ud|cv|pt|tk|toko|warung|kedai|usaha)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Mendeteksi potensi duplikasi nama usaha dalam kecamatan yang sama atau jarak
 * koordinat yang berdekatan (< 100 meter) untuk membantu verifikasi Admin LPNU.
 */
export function detectPotentialDuplicateBusinesses(
  items: DuplicateCandidateInput[]
): Map<string, PotentialDuplicateHint[]> {
  const map = new Map<string, PotentialDuplicateHint[]>();
  const normalizedNames = items.map((item) => normalizeBusinessName(item.name));

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      const normA = normalizedNames[i];
      const normB = normalizedNames[j];

      const sameDistrict = a.district_id === b.district_id;
      const similarName =
        Boolean(normA && normB) &&
        (normA === normB ||
          (normA.length >= 5 &&
            normB.length >= 5 &&
            (normA.includes(normB) || normB.includes(normA))));

      const distance = haversineMeters(
        a.latitude,
        a.longitude,
        b.latitude,
        b.longitude
      );
      const veryCloseCoords = Number.isFinite(distance) && distance < 100;

      if (!(sameDistrict && similarName) && !veryCloseCoords) {
        continue;
      }

      const reason =
        sameDistrict && similarName && veryCloseCoords
          ? "Nama serupa & koordinat berdekatan (<100 m)"
          : sameDistrict && similarName
          ? "Nama usaha serupa di kecamatan sama"
          : `Titik koordinat berdekatan (~${Math.round(distance)} m)`;

      const listA = map.get(a.id) ?? [];
      listA.push({ id: b.id, name: b.name, reason });
      map.set(a.id, listA);

      const listB = map.get(b.id) ?? [];
      listB.push({ id: a.id, name: a.name, reason });
      map.set(b.id, listB);
    }
  }

  return map;
}
