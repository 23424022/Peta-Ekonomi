import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import {
  detectPotentialDuplicateBusinesses,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

const VALID_STATUSES = new Set([
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REVISION",
  "REJECTED",
  "INACTIVE",
]);

const BASE_ADMIN_SELECT = `
  id,
  owner_id,
  name,
  owner_name,
  address_street,
  district_id,
  village_id,
  category_id,
  regency,
  latitude,
  longitude,
  google_maps_url,
  whatsapp_number,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  social_media_links,
  served_events,
  status,
  latest_review_note,
  verified_at,
  created_at,
  updated_at,
  category:categories!inner(id, name, slug, icon_name, marker_color),
  district:districts!inner(id, code, name),
  village:villages!inner(id, district_id, name, type),
  owner:users!businesses_owner_id_fkey(id, full_name, email, whatsapp_number),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at),
  private_doc:business_private_docs(business_id, nib_number, nib_document_path, created_at)
`;

const EXTENDED_ADMIN_SELECT = `
  id,
  owner_id,
  name,
  owner_name,
  address_street,
  district_id,
  village_id,
  category_id,
  regency,
  latitude,
  longitude,
  google_maps_url,
  whatsapp_number,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  social_media_links,
  served_events,
  status,
  latest_review_note,
  verified_at,
  created_at,
  updated_at,
  subcategory,
  established_year,
  business_scale,
  scale_basis,
  institutional_affiliation,
  manager_role,
  institution_name,
  products_summary,
  production_capacity,
  target_market,
  employee_count_range,
  legal_statuses,
  partnership_needs,
  partnership_note,
  show_whatsapp_public,
  show_employee_public,
  consent_data_processing,
  consent_public_display,
  consent_accepted_at,
  is_simulation,
  last_data_confirmed_at,
  category:categories!inner(id, name, slug, icon_name, marker_color),
  district:districts!inner(id, code, name),
  village:villages!inner(id, district_id, name, type),
  owner:users!businesses_owner_id_fkey(id, full_name, email, whatsapp_number),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at),
  private_doc:business_private_docs(business_id, nib_number, nib_document_path, created_at)
`;

const SYNC_EXTENDED_ADMIN_SELECT = `
  id,
  owner_id,
  name,
  owner_name,
  address_street,
  district_id,
  village_id,
  category_id,
  regency,
  latitude,
  longitude,
  google_maps_url,
  whatsapp_number,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  social_media_links,
  served_events,
  status,
  latest_review_note,
  verified_at,
  created_at,
  updated_at,
  subcategory,
  established_year,
  business_scale,
  scale_basis,
  institutional_affiliation,
  manager_role,
  institution_name,
  products_summary,
  production_capacity,
  target_market,
  employee_count_range,
  legal_statuses,
  partnership_needs,
  partnership_note,
  show_whatsapp_public,
  show_employee_public,
  consent_data_processing,
  consent_public_display,
  consent_accepted_at,
  is_simulation,
  last_data_confirmed_at,
  source,
  external_id,
  last_synced_at,
  needs_map_pin,
  category:categories!inner(id, name, slug, icon_name, marker_color),
  district:districts!inner(id, code, name),
  village:villages!inner(id, district_id, name, type),
  owner:users!businesses_owner_id_fkey(id, full_name, email, whatsapp_number),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at),
  private_doc:business_private_docs(business_id, nib_number, nib_document_path, created_at)
`;

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim();
  const districtId = searchParams.get("district_id")?.trim();
  const categoryId = searchParams.get("category_id")?.trim();
  const businessScale = searchParams.get("business_scale")?.trim();
  const institutionalAffiliation = searchParams
    .get("institutional_affiliation")
    ?.trim();
  const isSimulationParam = searchParams.get("is_simulation")?.trim();
  const needsMapPinParam = searchParams.get("needs_map_pin")?.trim();
  const sourceParam = searchParams.get("source")?.trim();
  const q = searchParams.get("q")?.trim();
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? "20");

  const page = Number.isFinite(rawPage) ? Math.max(Math.trunc(rawPage), 1) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
    : 20;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const buildQuery = (level: "sync" | "extended" | "base") => {
    const selectClause =
      level === "sync"
        ? SYNC_EXTENDED_ADMIN_SELECT
        : level === "extended"
        ? EXTENDED_ADMIN_SELECT
        : BASE_ADMIN_SELECT;

    let query = db
      .from("businesses")
      .select(selectClause, {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status && VALID_STATUSES.has(status)) {
      query = query.eq("status", status);
    }
    if (districtId) {
      query = query.eq("district_id", districtId);
    }
    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }
    if (level === "sync" || level === "extended") {
      if (businessScale) {
        query = query.eq("business_scale", businessScale);
      }
      if (institutionalAffiliation) {
        query = query.eq("institutional_affiliation", institutionalAffiliation);
      }
      if (isSimulationParam === "true") {
        query = query.eq("is_simulation", true);
      } else if (isSimulationParam === "false") {
        query = query.eq("is_simulation", false);
      }
    }
    if (level === "sync") {
      if (needsMapPinParam === "true") {
        query = query.eq("needs_map_pin", true);
      } else if (needsMapPinParam === "false") {
        query = query.eq("needs_map_pin", false);
      }
      if (sourceParam === "mandiri" || sourceParam === "sitasnuda") {
        query = query.eq("source", sourceParam);
      }
    }
    if (q && q.length > 0) {
      const escaped = q.replace(/[%_,]/g, "");
      if (escaped.length > 0) {
        query = query.or(
          `name.ilike.%${escaped}%,owner_name.ilike.%${escaped}%,address_street.ilike.%${escaped}%`
        );
      }
    }

    return query;
  };

  const [initialBizRes, { data: allCoordsForDup }] = await Promise.all([
    buildQuery("sync"),
    db.from("businesses").select("id, name, district_id, latitude, longitude").limit(500),
  ]);
  let { data, error, count } = initialBizRes;

  if (error && isMissingExtendedSchemaError(error)) {
    const extFallback = await buildQuery("extended");
    data = extFallback.data as typeof data;
    error = extFallback.error;
    count = extFallback.count;
  }

  if (error && isMissingExtendedSchemaError(error)) {
    const fallback = await buildQuery("base");
    data = fallback.data as typeof data;
    error = fallback.error;
    count = fallback.count;
  }

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat data usaha untuk admin.",
      500
    );
  }

  const duplicateMap = detectPotentialDuplicateBusinesses(
    (allCoordsForDup ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      district_id: r.district_id,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
    }))
  );

  const items = ((data ?? []) as unknown as Array<Record<string, unknown>>).map(
    (item) => {
      const rawPhotos = Array.isArray(item.photos) ? item.photos : [];
      const photos = [...rawPhotos].sort(
        (a: { sort_order?: number }, b: { sort_order?: number }) =>
          (a.sort_order ?? 99) - (b.sort_order ?? 99)
      );
      const privateDocs = Array.isArray(item.private_doc)
        ? item.private_doc
        : item.private_doc
        ? [item.private_doc]
        : [];

      return {
        ...item,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        revision_note:
          item.status === "REVISION" ? item.latest_review_note ?? null : null,
        rejected_reason:
          item.status === "REJECTED" ? item.latest_review_note ?? null : null,
        submitted_at: item.created_at,
        photos,
        has_nib_doc: privateDocs.some((doc) =>
          Boolean(doc?.nib_document_path || doc?.nib_number)
        ),
        nib_doc: privateDocs[0] ?? null,
        potential_duplicates: duplicateMap.get(String(item.id)) ?? [],
      };
    }
  );

  return jsonSuccess(items, {
    total: count ?? items.length,
    page,
    limit,
  });
}
