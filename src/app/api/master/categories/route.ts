import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import {
  getSubcategoriesForCategory,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const supabase = await createSupabaseServerClient();

  let { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, slug, icon_name, marker_color, sort_order, is_active, subcategories, description"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error && isMissingExtendedSchemaError(error)) {
    const fallbackRes = await supabase
      .from("categories")
      .select("id, name, slug, icon_name, marker_color, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    data = (fallbackRes.data ?? []).map((row) => ({
      ...row,
      subcategories: [],
      description: null,
    }));
    error = fallbackRes.error;
  }

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat daftar kategori usaha.", 500);
  }

  const enriched = (data ?? []).map((cat) => ({
    ...cat,
    subcategories: getSubcategoriesForCategory(
      cat.slug,
      Array.isArray(cat.subcategories) ? cat.subcategories : undefined
    ),
  }));

  return jsonSuccess(enriched);
}
