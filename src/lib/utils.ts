import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BusinessStatus, NuAffiliation, UserRole } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BUSINESS_STATUS_LABELS: Record<BusinessStatus, string> = {
  DRAFT: "Draf",
  PENDING: "Menunggu Verifikasi",
  APPROVED: "Terverifikasi",
  REVISION: "Perlu Revisi",
  REJECTED: "Ditolak",
  INACTIVE: "Nonaktif",
};

export const NU_AFFILIATION_LABELS: Record<NuAffiliation, string> = {
  WARGA_NU: "Warga NU",
  SIMPATISAN_NU: "Simpatisan NU",
  MITRA_NON_NU: "Mitra Non-NU",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  USER: "Pengguna",
  PEMILIK_USAHA: "Pemilik Usaha",
  ADMIN: "Admin LPNU",
};

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+62")) {
    return digits;
  }
  if (digits.startsWith("62")) {
    return `+${digits}`;
  }
  if (digits.startsWith("0")) {
    return `+62${digits.slice(1)}`;
  }
  return digits;
}

export function formatWhatsappDisplay(raw: string): string {
  const normalized = normalizeWhatsappNumber(raw);
  if (normalized.startsWith("+62")) {
    return `0${normalized.slice(3)}`;
  }
  return raw;
}

export function formatIndonesianDate(
  isoOrDate?: string | Date | null
): string {
  if (!isoOrDate) return "-";
  const parsed = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}
