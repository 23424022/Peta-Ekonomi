import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import {
  PRIVATE_DOCS_BUCKET,
  PUBLIC_PHOTOS_BUCKET,
  buildUserStoragePath,
  validateUploadFile,
  type UploadKind,
} from "@/lib/storage/business-storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(
      "VALIDATION_ERROR",
      "Permintaan unggah berkas harus berformat multipart/form-data.",
      400
    );
  }

  const file = formData.get("file");
  const rawKind = formData.get("kind");
  const kind: UploadKind = rawKind === "nib" ? "nib" : "photo";

  if (!(file instanceof File)) {
    return jsonError("VALIDATION_ERROR", "Berkas yang akan diunggah tidak ditemukan.", 400);
  }

  const check = validateUploadFile(file, kind);
  if (!check.ok) {
    return jsonError("VALIDATION_ERROR", check.message, 400);
  }

  const storagePath = buildUserStoragePath(auth.context.user.id, kind, file.type);
  const bucket = kind === "nib" ? PRIVATE_DOCS_BUCKET : PUBLIC_PHOTOS_BUCKET;

  const buffer = Buffer.from(await file.arrayBuffer());
  const storageClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const { error: uploadError } = await storageClient.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal mengunggah berkas ke penyimpanan Supabase.",
      500
    );
  }

  if (kind === "nib") {
    return jsonSuccess(
      {
        kind: "nib",
        storage_path: storagePath,
        file_size_bytes: file.size,
        mime_type: file.type,
      },
      undefined,
      201
    );
  }

  const { data: publicUrlData } = storageClient.storage
    .from(PUBLIC_PHOTOS_BUCKET)
    .getPublicUrl(storagePath);

  return jsonSuccess(
    {
      kind: "photo",
      storage_path: storagePath,
      public_url: publicUrlData.publicUrl,
      file_size_bytes: file.size,
      mime_type: file.type,
    },
    undefined,
    201
  );
}
