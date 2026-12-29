import { NextResponse } from "next/server";
import { jsonError } from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const EXTENDED_SELECT = `
  id,
  name,
  latitude,
  longitude,
  nu_affiliation,
  description,
  subcategory,
  business_scale,
  institutional_affiliation,
  institution_name,
  partnership_needs,
  partnership_note,
  legal_statuses,
  is_simulation,
  category:categories!inner(id, name, slug, icon_name, marker_color),
  district:districts!inner(id, name),
  village:villages!inner(id, name, type),
  photos:business_photos(public_url, sort_order)
`;

const BASE_SELECT = `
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
`;

const PUBLIC_RATE_WINDOW_MS = 60_000;
const PUBLIC_RATE_MAX = 60;
const publicIpHits = new Map<string, number[]>();

function isPublicRateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const now = Date.now();
  const recent = (publicIpHits.get(ip) ?? []).filter(
    (ts) => now - ts < PUBLIC_RATE_WINDOW_MS
  );
  if (recent.length >= PUBLIC_RATE_MAX) {
    publicIpHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  publicIpHits.set(ip, recent);
  return false;
}

export async function GET(request: Request) {
  if (isPublicRateLimited(request)) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak permintaan. Coba lagi sebentar.",
      429
    );
  }

  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("category_id")?.trim();
  const districtId = searchParams.get("district_id")?.trim();
  const villageId = searchParams.get("village_id")?.trim();
  const businessScale = searchParams.get("business_scale")?.trim();
  const institutionalAffiliation = searchParams
    .get("institutional_affiliation")
    ?.trim();
  const nuAffiliation = searchParams.get("nu_affiliation")?.trim();
  const partnershipNeed = searchParams.get("partnership_need")?.trim();
  const excludeSimulation = searchParams.get("exclude_simulation") === "true";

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

  const buildQuery = (useExtended: boolean) => {
    let query = supabase
      .from("businesses")
      .select(useExtended ? EXTENDED_SELECT : BASE_SELECT)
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
    if (nuAffiliation) query = query.eq("nu_affiliation", nuAffiliation);

    if (useExtended) {
      if (businessScale) query = query.eq("business_scale", businessScale);
      if (institutionalAffiliation) {
        query = query.eq("institutional_affiliation", institutionalAffiliation);
      }
      if (partnershipNeed) {
        query = query.contains("partnership_needs", [partnershipNeed]);
      }
      if (excludeSimulation) {
        query = query.eq("is_simulation", false);
      }
    }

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

    return query;
  };

  let { data, error } = await buildQuery(true);
  if (error && isMissingExtendedSchemaError(error)) {
    const fallback = await buildQuery(false);
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat daftar usaha terverifikasi.",
      500
    );
  }

  const items = ((data ?? []) as unknown as Array<Record<string, unknown>>).map(
    (row) => {
      const rawPhotos = Array.isArray(row.photos) ? row.photos : [];
      const photos = [...rawPhotos].sort(
        (a: { sort_order?: number }, b: { sort_order?: number }) =>
          (a.sort_order ?? 99) - (b.sort_order ?? 99)
      );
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
        primary_photo_url:
          (photos[0] as { public_url?: string } | undefined)?.public_url ?? null,
        short_description: row.description,
        subcategory: row.subcategory ?? null,
        business_scale: row.business_scale ?? null,
        institutional_affiliation: row.institutional_affiliation ?? null,
        institution_name: row.institution_name ?? null,
        partnership_needs: Array.isArray(row.partnership_needs)
          ? row.partnership_needs
          : [],
        partnership_note: row.partnership_note ?? null,
        legal_statuses: Array.isArray(row.legal_statuses)
          ? row.legal_statuses
          : [],
        is_simulation: Boolean(row.is_simulation ?? false),
      };
    }
  );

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
