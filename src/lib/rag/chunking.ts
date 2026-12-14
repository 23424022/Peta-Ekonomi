import crypto from "node:crypto";
import {
  BUSINESS_SCALE_LABELS,
  INSTITUTIONAL_AFFILIATION_LABELS,
  LEGAL_STATUS_LABELS,
  PARTNERSHIP_NEED_LABELS,
  TARGET_MARKET_LABELS,
} from "@/lib/data/lpnu-taxonomy";
import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_VILLAGES_MASTER,
} from "@/lib/data/sidoarjo-villages";
import { SIDOARJO_DISTRICTS } from "@/lib/sidoarjo-regions";
import { NU_AFFILIATION_LABELS } from "@/lib/utils";
import type {
  BusinessScale,
  InstitutionalAffiliation,
  LegalStatus,
  NuAffiliation,
  PartnershipNeed,
  TargetMarket,
} from "@/types/database";

export type RagSourceType = "business" | "category" | "platform_guide";

export interface RagChunkDraft {
  sourceType: RagSourceType;
  sourceId: string;
  chunkIndex: number;
  title: string;
  content: string;
  contentHash: string;
  metadata: Record<string, unknown>;
}

export interface IndexableBusinessRow {
  id: string;
  name: string;
  owner_name: string;
  address_street: string;
  regency?: string | null;
  description: string;
  nu_affiliation: NuAffiliation;
  operational_hours?: string | null;
  price_range?: string | null;
  served_events?: string[] | null;
  subcategory?: string | null;
  business_scale?: BusinessScale | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  institution_name?: string | null;
  products_summary?: string | null;
  target_market?: TargetMarket | null;
  legal_statuses?: LegalStatus[] | null;
  partnership_needs?: PartnershipNeed[] | null;
  category?: { id?: string; name?: string; slug?: string } | null;
  district?: { id?: string; name?: string } | null;
  village?: { id?: string; name?: string; type?: string } | null;
}

export interface IndexableCategoryRow {
  id: string;
  name: string;
  slug: string;
  sort_order?: number;
}

export function computeContentHash(content: string): string {
  return crypto
    .createHash("sha256")
    .update(content.trim(), "utf8")
    .digest("hex");
}

/**
 * Memecah teks panjang menjadi chunk berukuran aman pada batas kalimat/kata
 * tanpa memotong kata di tengah.
 */
export function chunkText(
  text: string,
  maxChars = 750,
  overlapChars = 100
): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const safeOverlap = Math.max(0, Math.min(overlapChars, Math.floor(maxChars / 3)));
  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    const targetEnd = Math.min(clean.length, start + maxChars);
    let end = targetEnd;

    if (end < clean.length) {
      const newlineCut = clean.lastIndexOf("\n", targetEnd);
      const sentenceCut = Math.max(
        clean.lastIndexOf(". ", targetEnd),
        clean.lastIndexOf("; ", targetEnd)
      );
      const spaceCut = clean.lastIndexOf(" ", targetEnd);

      const minAcceptable = start + Math.floor(maxChars * 0.45);
      if (newlineCut >= minAcceptable) {
        end = newlineCut + 1;
      } else if (sentenceCut >= minAcceptable) {
        end = sentenceCut + 1;
      } else if (spaceCut > start) {
        end = spaceCut;
      }
    }

    const slice = clean.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= clean.length) break;

    const nextStart = Math.max(start + 1, end - safeOverlap);
    start = nextStart;
  }

  return chunks;
}

/**
 * Membangun chunk dokumen RAG hanya dari informasi publik usaha yang APPROVED
 * (tidak pernah menyertakan owner_id, email pribadi, atau dokumen privat NIB).
 */
export function buildBusinessRagChunks(row: IndexableBusinessRow): RagChunkDraft[] {
  const categoryName = row.category?.name ?? "Umum";
  const districtName = row.district?.name ?? "";
  const villageName = row.village?.name ?? "";
  const villagePrefix = row.village?.type === "KELURAHAN" ? "Kel." : "Desa";
  const locationParts = [
    villageName ? `${villagePrefix} ${villageName}` : "",
    districtName ? `Kec. ${districtName}` : "",
    row.regency || "Kabupaten Sidoarjo",
  ].filter(Boolean);
  const locationText = locationParts.join(", ");
  const affiliationLabel =
    NU_AFFILIATION_LABELS[row.nu_affiliation] ?? "Warga NU";

  const lines = [
    `Nama Usaha / Lembaga: ${row.name}`,
    `Kategori Bidang: ${categoryName}${row.subcategory ? ` (${row.subcategory})` : ""}`,
    `Afiliasi: ${affiliationLabel}${
      row.institutional_affiliation
        ? ` — ${INSTITUTIONAL_AFFILIATION_LABELS[row.institutional_affiliation]}`
        : ""
    }`,
    `Lokasi: ${locationText}`,
    `Alamat Lengkap: ${row.address_street}`,
    `Pengelola / Pemilik: ${row.owner_name}`,
    `Deskripsi Usaha: ${row.description}`,
  ];

  if (row.institution_name?.trim()) {
    lines.push(`Lembaga / Pesantren / Koperasi Induk: ${row.institution_name.trim()}`);
  }
  if (row.business_scale) {
    lines.push(`Skala Usaha: ${BUSINESS_SCALE_LABELS[row.business_scale]}`);
  }
  if (row.products_summary?.trim()) {
    lines.push(`Produk / Jasa Utama: ${row.products_summary.trim()}`);
  }
  if (row.target_market) {
    lines.push(`Jangkauan Pasar: ${TARGET_MARKET_LABELS[row.target_market]}`);
  }
  if (Array.isArray(row.legal_statuses) && row.legal_statuses.length > 0) {
    lines.push(
      `Status Legalitas: ${row.legal_statuses
        .map((l) => LEGAL_STATUS_LABELS[l] ?? l)
        .join(", ")}`
    );
  }
  if (Array.isArray(row.partnership_needs) && row.partnership_needs.length > 0) {
    lines.push(
      `Kebutuhan Kemitraan: ${row.partnership_needs
        .map((p) => PARTNERSHIP_NEED_LABELS[p] ?? p)
        .join(", ")}`
    );
  }
  if (row.operational_hours?.trim()) {
    lines.push(`Jam Operasional: ${row.operational_hours.trim()}`);
  }
  if (row.price_range?.trim()) {
    lines.push(`Kisaran Harga / Layanan: ${row.price_range.trim()}`);
  }
  if (Array.isArray(row.served_events) && row.served_events.length > 0) {
    lines.push(`Melayani Acara NU: ${row.served_events.join(", ")}`);
  }

  const fullText = lines.join("\n");
  const pieces = chunkText(fullText, 750, 80);

  return pieces.map((piece, idx) => ({
    sourceType: "business",
    sourceId: row.id,
    chunkIndex: idx,
    title: row.name,
    content: piece,
    contentHash: computeContentHash(piece),
    metadata: {
      business_id: row.id,
      name: row.name,
      category_name: categoryName,
      district_name: districtName,
      village_name: villageName,
      location: [
        villageName,
        districtName ? `Kec. ${districtName}` : "",
      ]
        .filter(Boolean)
        .join(", "),
      nu_affiliation: row.nu_affiliation,
      operational_hours: row.operational_hours ?? null,
      price_range: row.price_range ?? null,
      href: `/usaha/${row.id}`,
      map_href: `/peta?fokus=${encodeURIComponent(row.id)}`,
    },
  }));
}

export function buildCategoryRagChunks(
  categories: IndexableCategoryRow[]
): RagChunkDraft[] {
  if (categories.length === 0) return [];
  const summary = `Daftar kategori bidang usaha dan lembaga warga NU di Peta Perekonomian NU Sidoarjo: ${categories
    .map((c) => c.name)
    .join(", ")}. Pengguna dapat memfilter peta berdasarkan kategori tersebut di halaman /peta.`;

  return [
    {
      sourceType: "category",
      sourceId: "active-categories-summary",
      chunkIndex: 0,
      title: "Daftar Kategori Usaha NU Sidoarjo",
      content: summary,
      contentHash: computeContentHash(summary),
      metadata: {
        category_count: categories.length,
        slugs: categories.map((c) => c.slug),
        href: "/peta",
      },
    },
  ];
}

export function buildPlatformGuideChunks(): RagChunkDraft[] {
  const districtNames = SIDOARJO_DISTRICTS.map((d) => d.name).join(", ");

  const guides: Array<{
    id: string;
    title: string;
    href: string;
    content: string;
  }> = [
    {
      id: "coverage-sidoarjo",
      title: "Cakupan Wilayah Kabupaten Sidoarjo",
      href: "/peta",
      content: `Peta Perekonomian NU Sidoarjo adalah direktori dan peta interaktif usaha warga Nahdliyin yang dikelola PCNU dan LPNU Kabupaten Sidoarjo. Cakupannya meliputi 18 Kecamatan (${districtNames}), ${SIDOARJO_DESA_COUNT} Desa, dan ${SIDOARJO_KELURAHAN_COUNT} Kelurahan (total ${SIDOARJO_VILLAGES_MASTER.length} wilayah administratif). Penentuan titik lokasi usaha dikunci ketat hanya di dalam batas Kabupaten Sidoarjo.`,
    },
    {
      id: "register-business-guide",
      title: "Panduan Pendaftaran Usaha Baru",
      href: "/dashboard/usaha/baru",
      content:
        "Untuk mendaftarkan usaha di Peta Perekonomian NU Sidoarjo: (1) Buat akun atau masuk di halaman web (/register atau /login, mendukung Google maupun Email), atau daftar langsung melalui chatbot WhatsApp resmi dengan membalas '1' atau 'daftar' (khusus warga yang belum punya email/sandi). (2) Isi nama usaha, pemilik, kategori, kecamatan dan desa di Sidoarjo, alamat lengkap, nomor WhatsApp, deskripsi, jam operasional, kisaran harga, 1-3 foto usaha, dan tentukan pin lokasi di peta Sidoarjo. (3) Ajukan untuk diverifikasi Admin LPNU.",
    },
    {
      id: "verification-and-nib-privacy",
      title: "Alur Verifikasi Admin LPNU dan Privasi NIB",
      href: "/dashboard",
      content:
        "Setiap pengajuan usaha baru berstatus Menunggu Verifikasi oleh Admin PCNU/LPNU Kabupaten Sidoarjo. Apabila perlu perbaikan foto, alamat, atau koordinat, status menjadi Perlu Revisi dengan catatan admin. Setelah disetujui (APPROVED), usaha tampil di peta publik. Nomor dan berkas NIB (13 digit angka) bersifat 100% privat—hanya bisa diakses pemilik dan admin verifikator, dan tidak pernah ditampilkan ke publik.",
    },
    {
      id: "contact-owner-guide",
      title: "Panduan Menghubungi Pemilik Usaha",
      href: "/peta",
      content:
        "Pengunjung dapat mencari usaha di halaman Peta Usaha (/peta) lalu membuka halaman Detail Usaha (/usaha/[id]) untuk melihat alamat, jam operasional, kisaran harga, arah rute Google Maps, tombol Hubungi via WhatsApp, serta tombol Chat Pemilik Usaha (chat internal real-time di dalam website setelah masuk akun).",
    },
  ];

  return guides.map((g) => ({
    sourceType: "platform_guide",
    sourceId: g.id,
    chunkIndex: 0,
    title: g.title,
    content: g.content,
    contentHash: computeContentHash(g.content),
    metadata: {
      guide_id: g.id,
      href: g.href,
    },
  }));
}
