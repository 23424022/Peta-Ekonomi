import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { profileUpdateSchema } from "@/lib/validations/auth";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  return jsonSuccess(auth.context.profile);
}

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.full_name !== undefined) {
    updatePayload.full_name = parsed.data.full_name;
  }
  if (parsed.data.whatsapp_number !== undefined) {
    updatePayload.whatsapp_number = parsed.data.whatsapp_number || null;
  }
  if (parsed.data.avatar_url !== undefined) {
    updatePayload.avatar_url = parsed.data.avatar_url;
  }

  if (Object.keys(updatePayload).length === 0) {
    return jsonSuccess(auth.context.profile);
  }

  const dbClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const { data: updated, error } = await dbClient
    .from("users")
    .update(updatePayload)
    .eq("id", auth.context.user.id)
    .select(
      "id, email, full_name, whatsapp_number, role, avatar_url, is_active, created_at, updated_at"
    )
    .single();

  if (error || !updated) {
    if (error?.code === "23514") {
      return jsonError(
        "VALIDATION_ERROR",
        "Format nama lengkap atau nomor WhatsApp tidak valid. Gunakan format 08 / 628 / +628 tanpa spasi.",
        400
      );
    }

    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memperbarui profil akun Anda. Silakan coba lagi.",
      500
    );
  }

  return jsonSuccess(updated);
}
