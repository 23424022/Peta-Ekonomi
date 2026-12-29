import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import {
  SitasnudaSchemaError,
  getSitasnudaSyncStatus,
  syncSitasnudaBusinesses,
} from "@/lib/sync/sitasnuda";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  try {
    const status = await getSitasnudaSyncStatus(db);
    return jsonSuccess(status);
  } catch (err) {
    return jsonError(
      "INTERNAL_ERROR",
      err instanceof Error
        ? err.message
        : "Gagal memeriksa status integrasi SITASNUDA.",
      500
    );
  }
}

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  try {
    const result = await syncSitasnudaBusinesses({
      db,
      actorId: auth.context.user.id,
    });
    return jsonSuccess(result);
  } catch (err) {
    if (err instanceof SitasnudaSchemaError) {
      return jsonError("INTERNAL_ERROR", err.message, 409);
    }
    return jsonError(
      "INTERNAL_ERROR",
      err instanceof Error
        ? err.message
        : "Terjadi gangguan saat menyinkronkan data SITASNUDA.",
      502
    );
  }
}
