import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, icon_name, marker_color, sort_order, is_active")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar kategori usaha.", 500);
  }

  return jsonSuccess(data ?? []);
}
