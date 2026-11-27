import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import type { BusinessStatus } from "@/types/database";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const [
    { data: businesses, error: bizErr },
    { data: districts, error: distErr },
    { data: categories, error: catErr },
    { count: usersCount, error: usersErr },
    { data: recentVerifs },
  ] = await Promise.all([
    admin
      .from("businesses")
      .select("id, status, district_id, category_id, nu_affiliation"),
    admin.from("districts").select("id, code, name").order("name"),
    admin
      .from("categories")
      .select("id, name, slug, marker_color, is_active")
      .order("sort_order"),
    admin.from("users").select("id", { count: "exact", head: true }),
    admin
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
        actor:users!verification_logs_actor_id_fkey(id, full_name)
        `
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (bizErr || distErr || catErr || usersErr) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat statistik dashboard admin.",
      500
    );
  }

  const statusCounts: Record<BusinessStatus, number> = {
    PENDING: 0,
    APPROVED: 0,
    REVISION: 0,
    REJECTED: 0,
    INACTIVE: 0,
  };

  const districtAgg = new Map<
    string,
    { total: number; approved: number; pending: number }
  >();
  const categoryAgg = new Map<string, { total: number; approved: number }>();

  for (const row of businesses ?? []) {
    const st = row.status as BusinessStatus;
    if (st in statusCounts) {
      statusCounts[st] += 1;
    }

    const dEntry = districtAgg.get(row.district_id) ?? {
      total: 0,
      approved: 0,
      pending: 0,
    };
    dEntry.total += 1;
    if (st === "APPROVED") dEntry.approved += 1;
    if (st === "PENDING") dEntry.pending += 1;
    districtAgg.set(row.district_id, dEntry);

    const cEntry = categoryAgg.get(row.category_id) ?? {
      total: 0,
      approved: 0,
    };
    cEntry.total += 1;
    if (st === "APPROVED") cEntry.approved += 1;
    categoryAgg.set(row.category_id, cEntry);
  }

  const byDistrict = (districts ?? []).map((d) => {
    const counts = districtAgg.get(d.id) ?? { total: 0, approved: 0, pending: 0 };
    return {
      id: d.id,
      code: d.code,
      name: d.name,
      ...counts,
    };
  });

  const byCategory = (categories ?? []).map((c) => {
    const counts = categoryAgg.get(c.id) ?? { total: 0, approved: 0 };
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      marker_color: c.marker_color,
      is_active: c.is_active,
      ...counts,
    };
  });

  const normalizedRecentVerifs = (recentVerifs ?? []).map((row) => {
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

  return jsonSuccess({
    summary: {
      total_businesses: businesses?.length ?? 0,
      status_counts: statusCounts,
      total_users: usersCount ?? 0,
      active_categories: (categories ?? []).filter((c) => c.is_active).length,
      total_districts: districts?.length ?? 0,
    },
    by_district: byDistrict,
    by_category: byCategory,
    recent_verifications: normalizedRecentVerifs,
  });
}
