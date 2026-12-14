import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

const BASE_OWNER_SELECT = `
  id,
  owner_id,
  category_id,
  name,
  owner_name,
  address_street,
  district_id,
  village_id,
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
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at),
  private_doc:business_private_docs(business_id, nib_number, nib_document_path, created_at)
`;

const EXTENDED_OWNER_SELECT = `
  id,
  owner_id,
  category_id,
  name,
  owner_name,
  address_street,
  district_id,
  village_id,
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
  is_simulation,
  last_data_confirmed_at,
  category:categories!inner(id, name, slug, icon_name, marker_color),
  district:districts!inner(id, code, name),
  village:villages!inner(id, district_id, name, type),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at),
  private_doc:business_private_docs(business_id, nib_number, nib_document_path, created_at)
`;

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const businessId = searchParams.get("id")?.trim();

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const isAdminWithTarget =
    Boolean(businessId) && auth.context.profile.role === "ADMIN";

  const buildQuery = (useExtended: boolean) => {
    let query = db
      .from("businesses")
      .select(useExtended ? EXTENDED_OWNER_SELECT : BASE_OWNER_SELECT)
      .order("created_at", { ascending: false });

    if (!isAdminWithTarget) {
      query = query.eq("owner_id", auth.context.user.id);
    }

    if (businessId) {
      query = query.eq("id", businessId);
    }

    return query;
  };

  let { data, error } = await buildQuery(true);
  if (error && isMissingExtendedSchemaError(error)) {
    const fallback = await buildQuery(false);
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar usaha Anda.", 500);
  }

  const normalized = ((data ?? []) as unknown as Array<Record<string, unknown>>).map(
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
      };
    }
  );

  if (businessId) {
    if (normalized.length === 0) {
      return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
    }
    return jsonSuccess(normalized[0]);
  }

  return jsonSuccess(normalized, { total: normalized.length });
}
