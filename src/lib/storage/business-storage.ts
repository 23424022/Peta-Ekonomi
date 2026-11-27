import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

export const PUBLIC_PHOTOS_BUCKET = "business-photos";
export const PRIVATE_DOCS_BUCKET = "business-docs-private";

export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_NIB_DOC_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_PHOTO_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const ALLOWED_NIB_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type UploadKind = "photo" | "nib";

export function validateUploadFile(
  file: File,
  kind: UploadKind
): { ok: true } | { ok: false; message: string } {
  if (kind === "photo") {
    if (!ALLOWED_PHOTO_MIME_TYPES.has(file.type)) {
      return {
        ok: false,
        message: "Format foto usaha hanya mendukung JPG, PNG, atau WebP.",
      };
    }
    if (file.size <= 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
      return {
        ok: false,
        message: "Ukuran setiap foto usaha maksimal 2 MB.",
      };
    }
    return { ok: true };
  }

  if (!ALLOWED_NIB_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      message: "Format dokumen NIB hanya mendukung PDF, JPG, PNG, atau WebP.",
    };
  }
  if (file.size <= 0 || file.size > MAX_NIB_DOC_SIZE_BYTES) {
    return {
      ok: false,
      message: "Ukuran dokumen NIB maksimal 5 MB.",
    };
  }
  return { ok: true };
}

function extensionFromMime(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return "bin";
  }
}

/**
 * Menghasilkan path storage dengan awalan userId agar lolos kebijakan RLS folder {auth.uid()}/...
 */
export function buildUserStoragePath(
  userId: string,
  kind: UploadKind,
  mimeType: string
): string {
  const folder = kind === "photo" ? "photos" : "nib";
  const ext = extensionFromMime(mimeType);
  const uniqueId = crypto.randomUUID();
  return `${userId}/${folder}/${Date.now()}-${uniqueId}.${ext}`;
}

export async function createPrivateNibSignedUrl(
  storagePath: string,
  expiresInSeconds = 120,
  fallbackClient?: SupabaseClient
): Promise<{ signedUrl: string | null; error: string | null }> {
  const storageClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : fallbackClient;

  if (!storageClient) {
    return {
      signedUrl: null,
      error: "Konfigurasi penyimpanan privat belum tersedia.",
    };
  }

  const { data, error } = await storageClient.storage
    .from(PRIVATE_DOCS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return {
      signedUrl: null,
      error: "Gagal membuat tautan pratinjau dokumen NIB.",
    };
  }

  return { signedUrl: data.signedUrl, error: null };
}
