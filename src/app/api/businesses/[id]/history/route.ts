import { z } from "zod";
import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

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
  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : supabase;

  const { data: business, error: bizErr } = await db
    .from("businesses")
    .select("id, owner_id, name, status")
    .eq("id", id)
    .maybeSingle();

  if (bizErr || !business) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  if (business.owner_id !== user.id && profile.role !== "ADMIN") {
    return jsonError(
      "FORBIDDEN",
      "Riwayat verifikasi hanya dapat dilihat oleh pemilik usaha atau Admin LPNU.",
      403
    );
  }

  const { data: logs, error: logsErr } = await db
    .from("verification_logs")
    .select(
      `
      id,
      business_id,
      actor_id,
      old_status,
      new_status,
      note,
      created_at,
      actor:users!verification_logs_actor_id_fkey(id, full_name, role)
      `
    )
    .eq("business_id", id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (logsErr) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat riwayat verifikasi usaha.",
      500
    );
  }

  const items = (logs ?? []).map((row) => {
    const actor = Array.isArray(row.actor)
      ? (row.actor[0] ?? null)
      : row.actor;
    return {
      id: row.id,
      business_id: row.business_id,
      actor_id: row.actor_id,
      old_status: row.old_status,
      new_status: row.new_status,
      note: row.note,
      created_at: row.created_at,
      actor,
    };
  });

  return jsonSuccess({
    business,
    logs: items,
  });
}
