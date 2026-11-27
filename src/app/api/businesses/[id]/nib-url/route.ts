import { z } from "zod";
import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import { createPrivateNibSignedUrl } from "@/lib/storage/business-storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  const { supabase, user, profile } = auth.context;
  const adminClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : supabase;

  const { data: business } = await adminClient
    .from("businesses")
    .select("id, owner_id")
    .eq("id", id)
    .single();

  if (!business) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  if (business.owner_id !== user.id && profile.role !== "ADMIN") {
    return jsonError(
      "FORBIDDEN",
      "Dokumen NIB bersifat privat dan hanya dapat diakses oleh pemilik usaha atau Admin LPNU.",
      403
    );
  }

  const { data: doc } = await adminClient
    .from("business_private_docs")
    .select("nib_number, nib_document_path")
    .eq("business_id", id)
    .maybeSingle();

  if (!doc) {
    return jsonError(
      "NOT_FOUND",
      "Usaha ini belum melampirkan nomor atau dokumen NIB.",
      404
    );
  }

  let signedUrl: string | null = null;
  if (doc.nib_document_path) {
    const signed = await createPrivateNibSignedUrl(
      doc.nib_document_path,
      120,
      supabase
    );
    if (signed.error) {
      return jsonError("INTERNAL_ERROR", signed.error, 500);
    }
    signedUrl = signed.signedUrl;
  }

  return jsonSuccess({
    nib_number: doc.nib_number,
    signed_url: signedUrl,
    expires_in: 120,
  });
}
