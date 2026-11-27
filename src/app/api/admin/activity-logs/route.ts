import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") === "aktivitas" ? "aktivitas" : "verifikasi";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? "25");

  const page = Number.isFinite(rawPage) ? Math.max(Math.trunc(rawPage), 1) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
    : 25;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  if (tab === "verifikasi") {
    const { data, error, count } = await admin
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
        business:businesses(id, name),
        actor:users!verification_logs_actor_id_fkey(id, full_name, email)
        `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      return jsonError(
        "INTERNAL_ERROR",
        "Gagal memuat riwayat verifikasi usaha.",
        500
      );
    }

    const items = (data ?? []).map((row) => {
      const business = Array.isArray(row.business)
        ? (row.business[0] ?? null)
        : row.business;
      const actor = Array.isArray(row.actor)
        ? (row.actor[0] ?? null)
        : row.actor;
      return {
        id: row.id,
        business_id: row.business_id,
        actor_id: row.actor_id,
        admin_id: row.actor_id,
        old_status: row.old_status,
        previous_status: row.old_status,
        new_status: row.new_status,
        note: row.note,
        created_at: row.created_at,
        business,
        actor,
        admin: actor,
      };
    });

    return jsonSuccess(
      { tab: "verifikasi", items },
      { total: count ?? items.length, page, limit }
    );
  }

  const { data, error, count } = await admin
    .from("activity_logs")
    .select(
      `
      id,
      actor_id,
      action,
      entity_type,
      entity_id,
      metadata,
      created_at,
      actor:users!activity_logs_actor_id_fkey(id, full_name, email)
      `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat log aktivitas sistem.",
      500
    );
  }

  return jsonSuccess(
    { tab: "aktivitas", items: data ?? [] },
    { total: count ?? (data?.length ?? 0), page, limit }
  );
}
