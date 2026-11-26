import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const { searchParams } = new URL(request.url);
  const districtId = searchParams.get("district_id");
  const supabase = await createSupabaseServerClient();

  const { data: districts, error: districtsError } = await supabase
    .from("districts")
    .select("id, code, name, center_lat, center_lng")
    .order("code", { ascending: true });

  if (districtsError) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat data 18 kecamatan Kabupaten Sidoarjo.",
      500
    );
  }

  let villagesQuery = supabase
    .from("villages")
    .select("id, district_id, name, type")
    .order("name", { ascending: true });

  if (districtId) {
    villagesQuery = villagesQuery.eq("district_id", districtId);
  }

  const { data: villages, error: villagesError } = await villagesQuery;
  if (villagesError) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat data desa dan kelurahan Kabupaten Sidoarjo.",
      500
    );
  }

  return jsonSuccess({
    districts: districts ?? [],
    villages: villages ?? [],
  });
}
