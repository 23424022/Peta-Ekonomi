import { NextResponse } from "next/server";
import { jsonError } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("category_id")?.trim();
  const districtId = searchParams.get("district_id")?.trim();
  const villageId = searchParams.get("village_id")?.trim();

  const minLat = searchParams.get("min_lat");
  const maxLat = searchParams.get("max_lat");
  const minLng = searchParams.get("min_lng");
  const maxLng = searchParams.get("max_lng");

  const rawLimit = Number(searchParams.get("limit") ?? "100");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300)
    : 100;

  const supabase = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : await createSupabaseServerClient();

  let query = supabase
    .from("businesses")
    .select(
      `
      id,
      name,
      latitude,
      longitude,
      nu_affiliation,
      description,
      category:categories!inner(id, name, slug, icon_name, marker_color),
      district:districts!inner(id, name),
      village:villages!inner(id, name, type),
      photos:business_photos(public_url, sort_order)
      `
    )
    .eq("status", "APPROVED")
    .order("verified_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (q) {
    const safeQ = q.replace(/[,()%]/g, " ").trim();
    if (safeQ) {
      query = query.or(
        `name.ilike.%${safeQ}%,description.ilike.%${safeQ}%`
      );
    }
  }
  if (categoryId) query = query.eq("category_id", categoryId);
  if (districtId) query = query.eq("district_id", districtId);
  if (villageId) query = query.eq("village_id", villageId);

  if (minLat && maxLat && minLng && maxLng) {
    const nMinLat = Number(minLat);
    const nMaxLat = Number(maxLat);
    const nMinLng = Number(minLng);
    const nMaxLng = Number(maxLng);
    if (
      Number.isFinite(nMinLat) &&
      Number.isFinite(nMaxLat) &&
      Number.isFinite(nMinLng) &&
      Number.isFinite(nMaxLng)
    ) {
      query = query
        .gte("latitude", nMinLat)
        .lte("latitude", nMaxLat)
        .gte("longitude", nMinLng)
        .lte("longitude", nMaxLng);
    }
  }

  const { data, error } = await query;
  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat daftar usaha terverifikasi.",
      500
    );
  }

  const items = (data ?? []).map((row) => {
    const photos = Array.isArray(row.photos)
      ? [...row.photos].sort((a, b) => a.sort_order - b.sort_order)
      : [];
    const category = Array.isArray(row.category)
      ? (row.category[0] ?? null)
      : row.category;
    const district = Array.isArray(row.district)
      ? (row.district[0] ?? null)
      : row.district;
    const village = Array.isArray(row.village)
      ? (row.village[0] ?? null)
      : row.village;

    return {
      id: row.id,
      name: row.name,
      category,
      district,
      village,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      nu_affiliation: row.nu_affiliation,
      primary_photo_url: photos[0]?.public_url ?? null,
      short_description: row.description,
    };
  });

  return NextResponse.json(
    {
      success: true,
      data: items,
      meta: { total: items.length, limit },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
