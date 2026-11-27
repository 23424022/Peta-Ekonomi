import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAdmin,
} from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { categorySchema } from "@/lib/validations/business";

const uuidSchema = z.string().uuid();
const updateCategorySchema = categorySchema.partial();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  const parsed = updateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      "Data pembaruan kategori tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const { data: existing } = await admin
    .from("categories")
    .select("id, name, slug")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return jsonError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  if (parsed.data.slug && parsed.data.slug !== existing.slug) {
    const { data: conflict } = await admin
      .from("categories")
      .select("id")
      .eq("slug", parsed.data.slug)
      .neq("id", id)
      .maybeSingle();

    if (conflict) {
      return jsonError(
        "VALIDATION_ERROR",
        "Slug kategori sudah digunakan.",
        400,
        { slug: ["Slug kategori sudah digunakan."] }
      );
    }
  }

  const { data: updated, error } = await admin
    .from("categories")
    .update(parsed.data)
    .eq("id", id)
    .select("id, name, slug, icon_name, marker_color, sort_order, is_active, created_at")
    .single();

  if (error || !updated) {
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui kategori.", 500);
  }

  await admin.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "CATEGORY_UPDATED",
    entity_type: "CATEGORY",
    entity_id: id,
    metadata: parsed.data,
  });

  return jsonSuccess(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const { count } = await admin
    .from("businesses")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if ((count ?? 0) > 0) {
    return jsonError(
      "VALIDATION_ERROR",
      `Kategori masih digunakan oleh ${count} usaha. Nonaktifkan kategori alih-alih menghapusnya.`,
      400
    );
  }

  const { data: deleted, error } = await admin
    .from("categories")
    .delete()
    .eq("id", id)
    .select("id, name")
    .maybeSingle();

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal menghapus kategori.", 500);
  }
  if (!deleted) {
    return jsonError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  await admin.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "CATEGORY_DELETED",
    entity_type: "CATEGORY",
    entity_id: id,
    metadata: { name: deleted.name },
  });

  return jsonSuccess({ deleted: true, id });
}
