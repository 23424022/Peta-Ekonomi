import { NextResponse } from "next/server";
import { jsonError } from "@/lib/auth/guards";
import {
  BUSINESS_SCALE_OPTIONS,
  EMPLOYEE_COUNT_RANGE_OPTIONS,
  INSTITUTIONAL_AFFILIATION_OPTIONS,
  LEGAL_STATUS_OPTIONS,
  PARTNERSHIP_NEED_OPTIONS,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
import {
  PROTOTYPE_CATEGORIES,
  PROTOTYPE_DISTRICTS,
  PROTOTYPE_MAP_ITEMS,
  PROTOTYPE_VILLAGES,
} from "@/lib/data/prototype-businesses";
import { SIDOARJO_TOTAL_VILLAGES } from "@/lib/data/sidoarjo-villages";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createClient } from "@supabase/supabase-js";
import type {
  BusinessScale,
  EmployeeCountRange,
  InstitutionalAffiliation,
  LegalStatus,
  PartnershipNeed,
} from "@/types/database";

export const dynamic = "force-dynamic";

function createPublicReadClient() {
  if (isSupabaseServiceRoleConfigured()) {
    return createSupabaseAdminClient();
  }
  const { url, anonKey } = getSupabasePublicEnv();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getCompletenessLevel(
  approvedCount: number,
  coveragePct: number
): string {
  if (approvedCount === 0) return "Belum ada entri terverifikasi";
  if (coveragePct >= 25 || approvedCount >= 5) return "Pendataan aktif & cukup merata";
  return "Pendataan awal (peluang ekspansi pengumpulan data)";
}

const INDICATOR_DEFINITIONS = [
  {
    key: "official_verified_count",
    label: "Usaha Terverifikasi Resmi",
    definition:
      "Jumlah entitas usaha berstatus Terverifikasi (APPROVED) yang bukan berlabel data simulasi/uji coba.",
  },
  {
    key: "coverage_pct",
    label: "Tingkat Kelengkapan Pendataan Desa",
    definition:
      "Persentase jumlah desa/kelurahan dalam satu kecamatan yang sudah memiliki minimal 1 usaha terverifikasi terhadap total desa/kelurahan di kecamatan tersebut. Wilayah dengan jumlah sedikit tidak dilabeli kurang berkembang, melainkan peluang perluasan pendataan.",
  },
  {
    key: "business_scale",
    label: "Klasifikasi Skala Usaha",
    definition:
      "Pengelompokan skala usaha mengacu kriteria UMKM PP Nomor 7 Tahun 2021 (Mikro, Kecil, Menengah, Besar) serta kategori Rintisan/Startup.",
  },
  {
    key: "employee_count_range",
    label: "Sebaran Tenaga Kerja",
    definition:
      "Agregasi rentang tenaga kerja hanya dihitung dari usaha yang menyetujui penayangan rentang tenaga kerja pada publikasi (show_employee_public = true).",
  },
];

const STATS_RATE_WINDOW_MS = 60_000;
const STATS_RATE_MAX = 60;
const statsIpHits = new Map<string, number[]>();

function isStatsRateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const now = Date.now();
  const recent = (statsIpHits.get(ip) ?? []).filter(
    (ts) => now - ts < STATS_RATE_WINDOW_MS
  );
  if (recent.length >= STATS_RATE_MAX) {
    statsIpHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  statsIpHits.set(ip, recent);
  return false;
}

export async function GET(request: Request) {
  if (isStatsRateLimited(request)) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak permintaan statistik. Coba lagi sebentar.",
      429
    );
  }

  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const byDistrict = PROTOTYPE_DISTRICTS.map((dist) => {
      const distVillages = PROTOTYPE_VILLAGES.filter(
        (v) => v.district_id === dist.id
      );
      const distBiz = PROTOTYPE_MAP_ITEMS.filter(
        (b) => b.district.id === dist.id
      );
      const coveredSet = new Set(distBiz.map((b) => b.village.id));
      const totalVillages = distVillages.length || 1;
      const coveragePct = Math.round((coveredSet.size / totalVillages) * 100);
      return {
        id: dist.id,
        code: dist.code,
        name: dist.name,
        approved: distBiz.length,
        total_villages: distVillages.length,
        covered_villages: coveredSet.size,
        coverage_pct: coveragePct,
        top_category: distBiz[0]?.category.name ?? null,
        completeness_label: getCompletenessLevel(distBiz.length, coveragePct),
      };
    });

    const byCategory = PROTOTYPE_CATEGORIES.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      marker_color: cat.marker_color,
      count: PROTOTYPE_MAP_ITEMS.filter((b) => b.category.id === cat.id).length,
    }));

    return NextResponse.json({
      success: true,
      data: {
        updated_at: nowIso,
        is_prototype_mode: true,
        extended_schema_ready: false,
        summary: {
          official_verified_count: 0,
          total_registered_count: PROTOTYPE_MAP_ITEMS.length,
          simulation_count: PROTOTYPE_MAP_ITEMS.length,
          covered_districts_count: byDistrict.filter((d) => d.approved > 0).length,
          total_districts: 18,
          covered_villages_count: new Set(
            PROTOTYPE_MAP_ITEMS.map((b) => b.village.id)
          ).size,
          total_villages: PROTOTYPE_VILLAGES.length,
        },
        by_district: byDistrict,
        by_category: byCategory,
        by_scale: BUSINESS_SCALE_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: 0,
        })),
        by_affiliation: INSTITUTIONAL_AFFILIATION_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: 0,
        })),
        by_legal_status: LEGAL_STATUS_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: 0,
        })),
        by_employee_range: EMPLOYEE_COUNT_RANGE_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: 0,
        })),
        by_partnership_need: PARTNERSHIP_NEED_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: 0,
        })),
        indicator_definitions: INDICATOR_DEFINITIONS,
      },
    });
  }

  const db = createPublicReadClient();

  const [
    { data: districts, error: distErr },
    { data: villages, error: vilErr },
    { data: categories, error: catErr },
    bizExtRes,
  ] = await Promise.all([
    db.from("districts").select("id, code, name").order("code"),
    db.from("villages").select("id, district_id"),
    db
      .from("categories")
      .select("id, name, slug, marker_color, is_active")
      .eq("is_active", true)
      .order("sort_order"),
    db
      .from("businesses")
      .select(
        `
        id,
        status,
        district_id,
        village_id,
        category_id,
        nu_affiliation,
        business_scale,
        institutional_affiliation,
        employee_count_range,
        show_employee_public,
        legal_statuses,
        partnership_needs,
        is_simulation
      `
      ),
  ]);

  let extendedSchemaReady = true;
  let bizRows = bizExtRes.data as Array<Record<string, unknown>> | null;
  let bizErr = bizExtRes.error;

  if (bizErr && isMissingExtendedSchemaError(bizErr)) {
    extendedSchemaReady = false;
    const fallback = await db
      .from("businesses")
      .select("id, status, district_id, village_id, category_id, nu_affiliation");
    bizRows = (fallback.data ?? []) as Array<Record<string, unknown>>;
    bizErr = fallback.error;
  }

  if (distErr || vilErr || catErr || bizErr) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal memuat statistik perekonomian.",
        },
      },
      { status: 500 }
    );
  }

  const allRows = bizRows ?? [];
  const simulationRows = allRows.filter((r) => Boolean(r.is_simulation));
  const officialRows = allRows.filter((r) => !r.is_simulation);
  const officialApproved = officialRows.filter((r) => r.status === "APPROVED");

  const villageCountByDistrict = new Map<string, number>();
  for (const v of villages ?? []) {
    villageCountByDistrict.set(
      v.district_id,
      (villageCountByDistrict.get(v.district_id) ?? 0) + 1
    );
  }

  const catNameById = new Map((categories ?? []).map((c) => [c.id, c.name]));

  const districtBuckets = new Map<
    string,
    {
      approved: number;
      villages: Set<string>;
      catCounts: Map<string, number>;
    }
  >();

  const categoryCounts = new Map<string, number>();
  const scaleCounts = new Map<BusinessScale, number>();
  const affiliationCounts = new Map<InstitutionalAffiliation, number>();
  const legalCounts = new Map<LegalStatus, number>();
  const employeeCounts = new Map<EmployeeCountRange, number>();
  const partnershipCounts = new Map<PartnershipNeed, number>();
  const coveredVillagesGlobal = new Set<string>();

  for (const row of officialApproved) {
    const dId = String(row.district_id);
    const vId = String(row.village_id);
    const cId = String(row.category_id);

    coveredVillagesGlobal.add(vId);
    categoryCounts.set(cId, (categoryCounts.get(cId) ?? 0) + 1);

    const dBucket = districtBuckets.get(dId) ?? {
      approved: 0,
      villages: new Set<string>(),
      catCounts: new Map<string, number>(),
    };
    dBucket.approved += 1;
    dBucket.villages.add(vId);
    dBucket.catCounts.set(cId, (dBucket.catCounts.get(cId) ?? 0) + 1);
    districtBuckets.set(dId, dBucket);

    if (row.business_scale) {
      const s = row.business_scale as BusinessScale;
      scaleCounts.set(s, (scaleCounts.get(s) ?? 0) + 1);
    }

    const instAff = (row.institutional_affiliation as InstitutionalAffiliation | null) ??
      (row.nu_affiliation === "WARGA_NU"
        ? "WARGA_NAHDLIYIN"
        : row.nu_affiliation === "MITRA_NON_NU"
        ? "MITRA_NON_NU"
        : null);
    if (instAff) {
      affiliationCounts.set(instAff, (affiliationCounts.get(instAff) ?? 0) + 1);
    }

    if (Array.isArray(row.legal_statuses)) {
      for (const ls of row.legal_statuses as LegalStatus[]) {
        legalCounts.set(ls, (legalCounts.get(ls) ?? 0) + 1);
      }
    }

    const showEmp =
      typeof row.show_employee_public === "boolean"
        ? row.show_employee_public
        : true;
    if (showEmp && row.employee_count_range) {
      const emp = row.employee_count_range as EmployeeCountRange;
      employeeCounts.set(emp, (employeeCounts.get(emp) ?? 0) + 1);
    }

    if (Array.isArray(row.partnership_needs)) {
      for (const pn of row.partnership_needs as PartnershipNeed[]) {
        partnershipCounts.set(pn, (partnershipCounts.get(pn) ?? 0) + 1);
      }
    }
  }

  const byDistrict = (districts ?? []).map((dist) => {
    const bucket = districtBuckets.get(dist.id);
    const totalVillages = villageCountByDistrict.get(dist.id) ?? 0;
    const coveredVillages = bucket?.villages.size ?? 0;
    const approved = bucket?.approved ?? 0;
    const coveragePct =
      totalVillages > 0 ? Math.round((coveredVillages / totalVillages) * 100) : 0;

    let topCategory: string | null = null;
    let topCount = 0;
    if (bucket) {
      for (const [catId, cnt] of bucket.catCounts.entries()) {
        if (cnt > topCount) {
          topCount = cnt;
          topCategory = catNameById.get(catId) ?? null;
        }
      }
    }

    return {
      id: dist.id,
      code: dist.code,
      name: dist.name,
      approved,
      total_villages: totalVillages,
      covered_villages: coveredVillages,
      coverage_pct: coveragePct,
      top_category: topCategory,
      completeness_label: getCompletenessLevel(approved, coveragePct),
    };
  });

  const byCategory = (categories ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    marker_color: c.marker_color,
    count: categoryCounts.get(c.id) ?? 0,
  }));

  return NextResponse.json(
    {
      success: true,
      data: {
        updated_at: nowIso,
        is_prototype_mode: allRows.length === 0,
        extended_schema_ready: extendedSchemaReady,
        summary: {
          official_verified_count: officialApproved.length,
          total_registered_count: officialRows.length,
          simulation_count: simulationRows.length,
          covered_districts_count: byDistrict.filter((d) => d.approved > 0).length,
          total_districts: districts?.length ?? 18,
          covered_villages_count: coveredVillagesGlobal.size,
          total_villages: Math.max(villages?.length ?? 0, SIDOARJO_TOTAL_VILLAGES),
        },
        by_district: byDistrict,
        by_category: byCategory,
        by_scale: BUSINESS_SCALE_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: scaleCounts.get(o.value) ?? 0,
        })),
        by_affiliation: INSTITUTIONAL_AFFILIATION_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: affiliationCounts.get(o.value) ?? 0,
        })),
        by_legal_status: LEGAL_STATUS_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: legalCounts.get(o.value) ?? 0,
        })),
        by_employee_range: EMPLOYEE_COUNT_RANGE_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: employeeCounts.get(o.value) ?? 0,
        })),
        by_partnership_need: PARTNERSHIP_NEED_OPTIONS.map((o) => ({
          key: o.value,
          label: o.label,
          count: partnershipCounts.get(o.value) ?? 0,
        })),
        indicator_definitions: INDICATOR_DEFINITIONS,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
