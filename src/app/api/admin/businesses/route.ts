import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

const VALID_STATUSES = new Set([
  "PENDING",
  "APPROVED",
  "REVISION",
  "REJECTED",
  "INACTIVE",
]);

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim();
  const districtId = searchParams.get("district_id")?.trim();
  const categoryId = searchParams.get("category_id")?.trim();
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
  let query = db
    .from("businesses")
    .select(
      `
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
      `,
      { count: "exact" }
    )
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
  if (q && q.length > 0) {
    const escaped = q.replace(/[%_,]/g, "");
    if (escaped.length > 0) {
      query = query.or(
        `name.ilike.%${escaped}%,owner_name.ilike.%${escaped}%,address_street.ilike.%${escaped}%`
      );
    }
  }

  const { data, error, count } = await query;

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat data usaha untuk admin.",
      500
    );
  }

  const items = (data ?? []).map((item) => {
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

  return jsonSuccess(items, {
    total: count ?? items.length,
    page,
    limit,
  });
}
