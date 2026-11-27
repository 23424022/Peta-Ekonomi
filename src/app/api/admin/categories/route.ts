import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAdmin,
} from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { categorySchema } from "@/lib/validations/business";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const [{ data: categories, error }, { data: businesses }] = await Promise.all([
    admin
      .from("categories")
      .select("id, name, slug, icon_name, marker_color, sort_order, is_active, created_at")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    admin.from("businesses").select("category_id"),
  ]);

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar kategori.", 500);
  }

  const counts = new Map<string, number>();
  for (const row of businesses ?? []) {
    counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
  }

  const enriched = (categories ?? []).map((cat) => ({
    ...cat,
    business_count: counts.get(cat.id) ?? 0,
  }));

  return jsonSuccess(enriched, { total: enriched.length });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      "Data kategori tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const { data: dupSlug } = await admin
    .from("categories")
    .select("id")
    .eq("slug", parsed.data.slug)
    .maybeSingle();

  if (dupSlug) {
    return jsonError(
      "VALIDATION_ERROR",
      "Slug kategori sudah digunakan. Silakan pilih slug lain.",
      400,
      { slug: ["Slug kategori sudah digunakan."] }
    );
  }

  const { data: created, error } = await admin
    .from("categories")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      icon_name: parsed.data.icon_name,
      marker_color: parsed.data.marker_color,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
    })
    .select("id, name, slug, icon_name, marker_color, sort_order, is_active, created_at")
    .single();

  if (error || !created) {
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan kategori baru.", 500);
  }

  await admin.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "CATEGORY_CREATED",
    entity_type: "CATEGORY",
    entity_id: created.id,
    metadata: { name: created.name, slug: created.slug },
  });

  return jsonSuccess({ ...created, business_count: 0 }, undefined, 201);
}
