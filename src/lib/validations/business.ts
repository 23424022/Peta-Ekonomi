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
});
