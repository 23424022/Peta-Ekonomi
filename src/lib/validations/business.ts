import { z } from "zod";
import { isPointInsideSidoarjoPolygon } from "@/lib/maps/sidoarjo-boundary";
import { whatsappSchema } from "@/lib/validations/auth";

export const SIDOARJO_LAT_MIN = -7.7;
export const SIDOARJO_LAT_MAX = -7.2;
export const SIDOARJO_LNG_MIN = 112.35;
export const SIDOARJO_LNG_MAX = 112.95;

export const SERVED_EVENTS_ENUM = z.enum([
  "Wisuda",
  "Pengajian",
  "Haul",
  "Hajatan",
]);

export const NU_AFFILIATION_ENUM = z.enum([
  "WARGA_NU",
  "SIMPATISAN_NU",
  "MITRA_NON_NU",
]);

export const BUSINESS_SCALE_ENUM = z.enum([
  "MIKRO",
  "KECIL",
  "MENENGAH",
  "BESAR",
  "STARTUP",
]);

export const INSTITUTIONAL_AFFILIATION_ENUM = z.enum([
  "WARGA_NAHDLIYIN",
  "PENGURUS_NU",
  "BADAN_OTONOM",
  "LEMBAGA_NU",
  "PESANTREN",
  "KOPERASI_BMT",
  "MITRA_NON_NU",
]);

export const MANAGER_ROLE_ENUM = z.enum([
  "PEMILIK_LANGSUNG",
  "PENGELOLA",
  "PENGURUS_LEMBAGA",
]);

export const TARGET_MARKET_ENUM = z.enum([
  "LOKAL_DESA",
  "KABUPATEN_SIDOARJO",
  "JAWA_TIMUR",
  "NASIONAL",
  "EKSPOR",
]);

export const EMPLOYEE_COUNT_RANGE_ENUM = z.enum([
  "1_4",
  "5_19",
  "20_99",
  "100_PLUS",
]);

export const LEGAL_STATUS_ENUM = z.enum([
  "NIB",
  "PIRT",
  "HALAL",
  "BPOM",
  "BADAN_HUKUM",
  "BELUM_ADA",
]);

export const PARTNERSHIP_NEED_ENUM = z.enum([
  "BAHAN_BAKU",
  "PEMASOK",
  "DISTRIBUTOR",
  "TENAGA_KERJA",
  "PELATIHAN",
  "PEMBIAYAAN",
  "PEMASARAN_DIGITAL",
  "CALON_MITRA",
]);

export const businessPhotoInputSchema = z.object({
  storage_path: z.string().trim().min(3, "Path foto tidak valid."),
  public_url: z.string().trim().url("URL foto tidak valid."),
  sort_order: z
    .number()
    .int()
    .min(1)
    .max(3, "Urutan foto harus antara 1 sampai 3."),
  file_size_bytes: z
    .number()
    .int()
    .positive("Ukuran file harus lebih dari 0.")
    .max(2097152, "Ukuran setiap foto maksimal 2 MB."),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"], {
    message: "Format foto hanya mendukung JPG, PNG, atau WebP.",
  }),
});

export const privateDocInputSchema = z.object({
  nib_number: z
    .string()
    .trim()
    .regex(
      /^\d{13}$/,
      "Nomor NIB wajib berupa 13 digit angka (tanpa huruf atau simbol)."
    )
    .nullable()
    .optional(),
  nib_document_path: z
    .string()
    .trim()
    .min(3, "Path dokumen NIB tidak valid.")
    .nullable()
    .optional(),
});

const socialMediaLinksSchema = z
  .record(z.string(), z.string().trim().url("Tautan media sosial harus berupa URL yang valid."))
  .optional()
  .default({});

const baseBusinessSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama usaha minimal 2 karakter.")
    .max(120, "Nama usaha maksimal 120 karakter."),
  owner_name: z
    .string()
    .trim()
    .min(2, "Nama pemilik usaha minimal 2 karakter.")
    .max(100, "Nama pemilik usaha maksimal 100 karakter."),
  category_id: z.string().uuid("Kategori usaha wajib dipilih."),
  subcategory: z
    .string()
    .trim()
    .max(100, "Subkategori maksimal 100 karakter.")
    .nullable()
    .optional(),
  established_year: z
    .number()
    .int("Tahun berdiri harus berupa bilangan bulat.")
    .min(1900, "Tahun berdiri tidak valid.")
    .max(new Date().getFullYear() + 1, "Tahun berdiri tidak boleh melebihi tahun berjalan.")
    .nullable()
    .optional(),
  district_id: z.string().uuid("Kecamatan di Sidoarjo wajib dipilih."),
  village_id: z.string().uuid("Desa atau kelurahan wajib dipilih."),
  address_street: z
    .string()
    .trim()
    .min(5, "Alamat jalan minimal 5 karakter.")
    .max(250, "Alamat jalan maksimal 250 karakter."),
  latitude: z
    .number()
    .min(
      SIDOARJO_LAT_MIN,
      "Titik lintang berada di luar batas wilayah Kabupaten Sidoarjo."
    )
    .max(
      SIDOARJO_LAT_MAX,
      "Titik lintang berada di luar batas wilayah Kabupaten Sidoarjo."
    ),
  longitude: z
    .number()
    .min(
      SIDOARJO_LNG_MIN,
      "Titik bujur berada di luar batas wilayah Kabupaten Sidoarjo."
    )
    .max(
      SIDOARJO_LNG_MAX,
      "Titik bujur berada di luar batas wilayah Kabupaten Sidoarjo."
    ),
  whatsapp_number: whatsappSchema,
  description: z
    .string()
    .trim()
    .min(1, "Deskripsi singkat usaha wajib diisi.")
    .max(300, "Deskripsi singkat usaha maksimal 300 karakter."),
  nu_affiliation: NU_AFFILIATION_ENUM,
  business_scale: BUSINESS_SCALE_ENUM.nullable().optional(),
  scale_basis: z
    .string()
    .trim()
    .max(160, "Dasar klasifikasi skala maksimal 160 karakter.")
    .nullable()
    .optional(),
  institutional_affiliation: INSTITUTIONAL_AFFILIATION_ENUM.nullable().optional(),
  manager_role: MANAGER_ROLE_ENUM.nullable().optional(),
  institution_name: z
    .string()
    .trim()
    .max(120, "Nama lembaga/pesantren/koperasi maksimal 120 karakter.")
    .nullable()
    .optional(),
  products_summary: z
    .string()
    .trim()
    .max(240, "Ringkasan produk atau jasa maksimal 240 karakter.")
    .nullable()
    .optional(),
  production_capacity: z
    .string()
    .trim()
    .max(120, "Kisaran kapasitas produksi maksimal 120 karakter.")
    .nullable()
    .optional(),
  target_market: TARGET_MARKET_ENUM.nullable().optional(),
  employee_count_range: EMPLOYEE_COUNT_RANGE_ENUM.nullable().optional(),
  legal_statuses: z.array(LEGAL_STATUS_ENUM).optional().default([]),
  partnership_needs: z.array(PARTNERSHIP_NEED_ENUM).optional().default([]),
  partnership_note: z
    .string()
    .trim()
    .max(240, "Catatan kemitraan maksimal 240 karakter.")
    .nullable()
    .optional(),
  operational_hours: z
    .string()
    .trim()
    .max(120, "Jam operasional maksimal 120 karakter.")
    .nullable()
    .optional(),
  price_range: z
    .string()
    .trim()
    .max(100, "Kisaran harga maksimal 100 karakter.")
    .nullable()
    .optional(),
  social_media_links: socialMediaLinksSchema,
  google_maps_url: z
    .string()
    .trim()
    .url("Tautan Google Maps harus berupa URL yang valid.")
    .nullable()
    .optional()
    .or(z.literal("")),
  served_events: z.array(SERVED_EVENTS_ENUM).optional().default([]),
  show_whatsapp_public: z.boolean().optional().default(true),
  show_employee_public: z.boolean().optional().default(true),
  consent_data_processing: z.boolean().optional().default(false),
  consent_public_display: z.boolean().optional().default(false),
  is_simulation: z.boolean().optional().default(false),
  photos: z
    .array(businessPhotoInputSchema)
    .min(1, "Unggah minimal 1 foto usaha.")
    .max(3, "Maksimal hanya 3 foto usaha yang diperbolehkan."),
  private_doc: privateDocInputSchema.optional(),
});

export const createBusinessSchema = baseBusinessSchema.superRefine((data, ctx) => {
  if (!isPointInsideSidoarjoPolygon(data.latitude, data.longitude)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["latitude"],
      message: "Titik koordinat wajib berada di dalam batas wilayah Kabupaten Sidoarjo.",
    });
  }
  if (!data.consent_data_processing) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["consent_data_processing"],
      message: "Anda wajib menyetujui pemrosesan data usaha untuk pendataan PCNU & LPNU Sidoarjo.",
    });
  }
  if (!data.consent_public_display) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["consent_public_display"],
      message: "Anda wajib menyetujui publikasi profil usaha di peta & direktori publik.",
    });
  }
});

export const updateBusinessSchema = baseBusinessSchema
  .omit({ photos: true })
  .partial()
  .extend({
    photos: z
      .array(businessPhotoInputSchema)
      .min(1, "Usaha wajib memiliki minimal 1 foto.")
      .max(3, "Maksimal hanya 3 foto usaha yang diperbolehkan.")
      .optional(),
    resubmit: z.boolean().optional(),
    deactivate: z.boolean().optional(),
    reactivate: z.boolean().optional(),
    confirm_data_accurate: z.boolean().optional(),
    is_simulation: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      typeof data.latitude === "number" &&
      typeof data.longitude === "number" &&
      !isPointInsideSidoarjoPolygon(data.latitude, data.longitude)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latitude"],
        message: "Titik koordinat wajib berada di dalam batas wilayah Kabupaten Sidoarjo.",
      });
    }
  });

export const verifyBusinessSchema = z
  .object({
    decision: z.enum(["APPROVED", "REVISION", "REJECTED", "INACTIVE"]),
    note: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.decision === "REVISION" || data.decision === "REJECTED") &&
      (!data.note || data.note.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message:
          "Catatan perbaikan atau alasan penolakan wajib diisi (minimal 5 karakter).",
      });
    }
  });

export const businessReportSchema = z.object({
  report_type: z.enum(["TUTUP", "PINDAH", "TIDAK_AKTIF", "KOREKSI_DATA", "DUPLIKAT"]),
  description: z
    .string()
    .trim()
    .min(5, "Keterangan laporan minimal 5 karakter.")
    .max(500, "Keterangan laporan maksimal 500 karakter."),
});

export const resolveBusinessReportSchema = z.object({
  report_id: z.string().uuid("ID laporan tidak valid."),
  status: z.enum(["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"]),
  admin_note: z.string().trim().max(500, "Catatan admin maksimal 500 karakter.").optional(),
});

export const mapsResolveSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Masukkan tautan Google Maps yang valid (diawali https://)."),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung.")
    .max(60),
  icon_name: z.string().trim().min(1).max(40).default("store"),
  marker_color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Warna marker harus format hex (#RRGGBB)."),
  sort_order: z.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true),
  subcategories: z.array(z.string().trim().min(1).max(80)).optional(),
  description: z.string().trim().max(240).nullable().optional(),
});
