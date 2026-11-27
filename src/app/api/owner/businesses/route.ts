import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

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

  let query = db
    .from("businesses")
    .select(
      `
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
      `
    )
    .order("created_at", { ascending: false });

  if (!isAdminWithTarget) {
    query = query.eq("owner_id", auth.context.user.id);
  }

  if (businessId) {
    query = query.eq("id", businessId);
  }

  const { data, error } = await query;

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar usaha Anda.", 500);
  }

  const normalized = (data ?? []).map((item) => {
    const photos = Array.isArray(item.photos)
      ? [...item.photos].sort((a, b) => a.sort_order - b.sort_order)
      : [];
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
  });

  if (businessId) {
    if (normalized.length === 0) {
      return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
    }
    return jsonSuccess(normalized[0]);
  }

  return jsonSuccess(normalized, { total: normalized.length });
}
