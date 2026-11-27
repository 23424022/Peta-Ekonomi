import { z } from "zod";
import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";

const markReadSchema = z.object({
  id: z.string().uuid("ID notifikasi tidak valid.").optional(),
  all: z.boolean().optional(),
  mark_all: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = { all: true };
  }

  const parsed = markReadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Permintaan tidak valid.",
      400
    );
  }

  const { supabase, user } = auth.context;
  const nowIso = new Date().toISOString();

  let query = supabase
    .from("notifications")
    .update({ is_read: true, read_at: nowIso })
    .eq("user_id", user.id)
    .eq("is_read", false);

  const markAll = Boolean(parsed.data.all || parsed.data.mark_all);
  if (parsed.data.id && !markAll) {
    query = query.eq("id", parsed.data.id);
  }

  const { error } = await query;
  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memperbarui status baca notifikasi.",
      500
    );
  }

  return jsonSuccess({ updated: true });
}
