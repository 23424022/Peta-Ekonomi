import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") ?? "30");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
    : 30;

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("notifications")
    .select("id, user_id, type, title, body, link_url, metadata, is_read, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar notifikasi.", 500);
  }

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  return jsonSuccess({
    items: data ?? [],
    unread_count: unreadCount ?? 0,
  });
}
