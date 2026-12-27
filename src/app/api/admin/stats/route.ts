import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import {
  BUSINESS_SCALE_OPTIONS,
  INSTITUTIONAL_AFFILIATION_OPTIONS,
  detectPotentialDuplicateBusinesses,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import type {
  BusinessScale,
  BusinessStatus,
  InstitutionalAffiliation,
} from "@/types/database";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const [
    bizExtRes,
    { data: districts, error: distErr },
    { data: categories, error: catErr },
    { count: usersCount, error: usersErr },
    { data: recentVerifs },
    openReportsRes,
  ] = await Promise.all([
    admin
      .from("businesses")
      .select(
        "id, name, status, district_id, category_id, latitude, longitude, nu_affiliation, business_scale, institutional_affiliation, is_simulation, source, needs_map_pin, last_synced_at"
      ),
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
    admin
      .from("business_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "OPEN"),
  ]);

  let businesses = bizExtRes.data as Array<Record<string, unknown>> | null;
  let bizErr = bizExtRes.error;

  if (bizErr && isMissingExtendedSchemaError(bizErr)) {
    const extFallback = await admin
      .from("businesses")
      .select(
        "id, name, status, district_id, category_id, latitude, longitude, nu_affiliation, business_scale, institutional_affiliation, is_simulation"
      );
    businesses = (extFallback.data ?? []) as Array<Record<string, unknown>>;
    bizErr = extFallback.error;
  }

  if (bizErr && isMissingExtendedSchemaError(bizErr)) {
    const fallback = await admin
      .from("businesses")
      .select("id, name, status, district_id, category_id, latitude, longitude, nu_affiliation");
    businesses = (fallback.data ?? []) as Array<Record<string, unknown>>;
    bizErr = fallback.error;
  }

  if (bizErr || distErr || catErr || usersErr) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat statistik dashboard admin.",
      500
    );
  }

  const openReportsCount =
    openReportsRes.error && isMissingExtendedSchemaError(openReportsRes.error)
      ? 0
      : openReportsRes.count ?? 0;

  const statusCounts: Record<BusinessStatus, number> = {
    DRAFT: 0,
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
  const scaleAgg = new Map<BusinessScale, number>();
  const affiliationAgg = new Map<InstitutionalAffiliation, number>();

  let simulationCount = 0;
  let realCount = 0;
  let needsMapPinCount = 0;
  let sitasnudaCount = 0;
  let lastSitasnudaSyncAt: string | null = null;

  for (const row of businesses ?? []) {
    const st = row.status as BusinessStatus;
    if (st in statusCounts) {
      statusCounts[st] += 1;
    }

    if (row.is_simulation) {
      simulationCount += 1;
    } else {
      realCount += 1;
    }

    if (row.needs_map_pin === true) {
      needsMapPinCount += 1;
    }
    if (row.source === "sitasnuda") {
      sitasnudaCount += 1;
      const syncTs = row.last_synced_at ? String(row.last_synced_at) : null;
      if (syncTs && (!lastSitasnudaSyncAt || syncTs > lastSitasnudaSyncAt)) {
        lastSitasnudaSyncAt = syncTs;
      }
    }

    const dId = String(row.district_id);
    const dEntry = districtAgg.get(dId) ?? {
      total: 0,
      approved: 0,
      pending: 0,
    };
    dEntry.total += 1;
    if (st === "APPROVED") dEntry.approved += 1;
    if (st === "PENDING") dEntry.pending += 1;
    districtAgg.set(dId, dEntry);

    const cId = String(row.category_id);
    const cEntry = categoryAgg.get(cId) ?? {
      total: 0,
      approved: 0,
    };
    cEntry.total += 1;
    if (st === "APPROVED") cEntry.approved += 1;
    categoryAgg.set(cId, cEntry);

    if (row.business_scale) {
      const sc = row.business_scale as BusinessScale;
      scaleAgg.set(sc, (scaleAgg.get(sc) ?? 0) + 1);
    }

    if (row.institutional_affiliation) {
      const aff = row.institutional_affiliation as InstitutionalAffiliation;
      affiliationAgg.set(aff, (affiliationAgg.get(aff) ?? 0) + 1);
    }
  }

  const duplicateMap = detectPotentialDuplicateBusinesses(
    (businesses ?? []).map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ""),
      district_id: String(r.district_id),
      latitude: Number(r.latitude ?? 0),
      longitude: Number(r.longitude ?? 0),
    }))
  );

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

  const byScale = BUSINESS_SCALE_OPTIONS.map((o) => ({
    key: o.value,
    label: o.label,
    count: scaleAgg.get(o.value) ?? 0,
  }));

  const byAffiliation = INSTITUTIONAL_AFFILIATION_OPTIONS.map((o) => ({
    key: o.value,
    label: o.label,
    count: affiliationAgg.get(o.value) ?? 0,
  }));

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
      real_count: realCount,
      simulation_count: simulationCount,
      needs_map_pin_count: needsMapPinCount,
      sitasnuda_count: sitasnudaCount,
      last_sitasnuda_sync_at: lastSitasnudaSyncAt,
      open_reports_count: openReportsCount,
      potential_duplicates_count: duplicateMap.size,
      status_counts: statusCounts,
      total_users: usersCount ?? 0,
      active_categories: (categories ?? []).filter((c) => c.is_active).length,
      total_districts: districts?.length ?? 0,
      updated_at: new Date().toISOString(),
    },
    by_district: byDistrict,
    by_category: byCategory,
    by_scale: byScale,
    by_affiliation: byAffiliation,
    recent_verifications: normalizedRecentVerifs,
  });
}
