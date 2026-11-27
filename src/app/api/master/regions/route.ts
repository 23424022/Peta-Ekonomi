import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import {
  PROTOTYPE_DISTRICTS,
  PROTOTYPE_VILLAGES,
} from "@/lib/data/prototype-businesses";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const districtId = searchParams.get("district_id")?.trim() || null;

  if (!isSupabaseConfigured() || districtId?.startsWith("dist-")) {
    const filteredVillages = districtId
      ? PROTOTYPE_VILLAGES.filter((v) => v.district_id === districtId)
      : PROTOTYPE_VILLAGES;
    return jsonSuccess({
      districts: PROTOTYPE_DISTRICTS,
      villages: filteredVillages,
    });
  }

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

  const resolvedDistricts =
    districts && districts.length > 0 ? districts : PROTOTYPE_DISTRICTS;
  const resolvedVillages =
    villages && villages.length > 0
      ? villages
      : districtId
      ? PROTOTYPE_VILLAGES.filter((v) => v.district_id === districtId)
      : PROTOTYPE_VILLAGES;

  return jsonSuccess({
    districts: resolvedDistricts,
    villages: resolvedVillages,
  });
}
