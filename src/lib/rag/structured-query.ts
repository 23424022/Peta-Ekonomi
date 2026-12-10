import { PROTOTYPE_CATEGORIES, PROTOTYPE_MAP_ITEMS } from "@/lib/data/prototype-businesses";
import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_VILLAGES_MASTER,
} from "@/lib/data/sidoarjo-villages";
import type { ChatBusinessSuggestion } from "@/lib/chatbot/assistant";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface StructuredPlatformContext {
  approvedCount: number;
  hasAnyDatabaseRecords: boolean;
  categoryNames: string[];
  categoryCounts: Array<{ name: string; count: number }>;
  districtCounts: Array<{ name: string; count: number }>;
  summaryText: string;
}

const BUSINESS_PUBLIC_JOIN_SELECT = `
  id,
  name,
  description,
  operational_hours,
  price_range,
  category:categories!inner(name, slug),
  district:districts!inner(name),
  village:villages!inner(name)
`;

function mapDbRowToSuggestion(
  row: Record<string, unknown>
): ChatBusinessSuggestion {
  const cat = (Array.isArray(row.category)
    ? row.category[0]
    : row.category) as { name?: string } | null;
  const dist = (Array.isArray(row.district)
    ? row.district[0]
    : row.district) as { name?: string } | null;
  const vil = (Array.isArray(row.village)
    ? row.village[0]
    : row.village) as { name?: string } | null;

  const location = [vil?.name, dist?.name ? `Kec. ${dist.name}` : ""]
    .filter(Boolean)
    .join(", ");

  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    category: cat?.name ?? "Umum",
    location: location || "Kabupaten Sidoarjo",
    href: `/usaha/${row.id}`,
    mapHref: `/peta?fokus=${encodeURIComponent(String(row.id))}`,
    operationalHours: row.operational_hours
      ? String(row.operational_hours)
      : null,
    priceRange: row.price_range ? String(row.price_range) : null,
  };
}

/**
 * Mengambil fakta numerik dan agregasi terstruktur melalui query SQL terparameterisasi
 * (tanpa akses SQL bebas dari LLM).
 */
export async function queryStructuredPlatformContext(options?: {
  matchedDistrictName?: string | null;
  matchedVillageName?: string | null;
}): Promise<StructuredPlatformContext> {
  if (!isSupabaseConfigured()) {
    const catMap = new Map<string, number>();
    const distMap = new Map<string, number>();
    for (const item of PROTOTYPE_MAP_ITEMS) {
      catMap.set(item.category.name, (catMap.get(item.category.name) ?? 0) + 1);
      distMap.set(item.district.name, (distMap.get(item.district.name) ?? 0) + 1);
    }

    const categoryCounts = Array.from(catMap.entries()).map(([name, count]) => ({
      name,
      count,
    }));
    const districtCounts = Array.from(distMap.entries()).map(([name, count]) => ({
      name,
      count,
    }));

    return {
      approvedCount: PROTOTYPE_MAP_ITEMS.length,
      hasAnyDatabaseRecords: false,
      categoryNames: PROTOTYPE_CATEGORIES.map((c) => c.name),
      categoryCounts,
      districtCounts,
      summaryText: buildStructuredSummaryText(
        PROTOTYPE_MAP_ITEMS.length,
        categoryCounts,
        districtCounts,
        options?.matchedDistrictName,
        options?.matchedVillageName
      ),
    };
  }

  try {
    const db = isSupabaseServiceRoleConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();

    const [anyRes, approvedRowsRes, categoriesRes] = await Promise.all([
      db.from("businesses").select("id", { count: "exact", head: true }),
      db
        .from("businesses")
        .select(
          "id, category:categories!inner(name), district:districts!inner(name)"
        )
        .eq("status", "APPROVED")
        .limit(500),
      db
        .from("categories")
        .select("name")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

    const hasAnyRecords = (anyRes.count ?? 0) > 0;
    const categoryNames =
      categoriesRes.data && categoriesRes.data.length > 0
        ? categoriesRes.data.map((c) => c.name)
        : PROTOTYPE_CATEGORIES.map((c) => c.name);

    const catCountMap = new Map<string, number>();
    const distCountMap = new Map<string, number>();

    for (const row of approvedRowsRes.data ?? []) {
      const cat = Array.isArray(row.category) ? row.category[0] : row.category;
      const dist = Array.isArray(row.district) ? row.district[0] : row.district;
      if (cat?.name) {
        catCountMap.set(cat.name, (catCountMap.get(cat.name) ?? 0) + 1);
      }
      if (dist?.name) {
        distCountMap.set(dist.name, (distCountMap.get(dist.name) ?? 0) + 1);
      }
    }

    const approvedCount = (approvedRowsRes.data ?? []).length;
    const categoryCounts = Array.from(catCountMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const districtCounts = Array.from(distCountMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      approvedCount,
      hasAnyDatabaseRecords: hasAnyRecords,
      categoryNames,
      categoryCounts,
      districtCounts,
      summaryText: buildStructuredSummaryText(
        approvedCount,
        categoryCounts,
        districtCounts,
        options?.matchedDistrictName,
        options?.matchedVillageName
      ),
    };
  } catch {
    return {
      approvedCount: 0,
      hasAnyDatabaseRecords: false,
      categoryNames: PROTOTYPE_CATEGORIES.map((c) => c.name),
      categoryCounts: [],
      districtCounts: [],
      summaryText: `Wilayah Kabupaten Sidoarjo: 18 Kecamatan, ${SIDOARJO_DESA_COUNT} Desa, ${SIDOARJO_KELURAHAN_COUNT} Kelurahan.`,
    };
  }
}

function buildStructuredSummaryText(
  approvedCount: number,
  categoryCounts: Array<{ name: string; count: number }>,
  districtCounts: Array<{ name: string; count: number }>,
  matchedDistrictName?: string | null,
  matchedVillageName?: string | null
): string {
  const catText =
    categoryCounts.length > 0
      ? categoryCounts.map((c) => `${c.name}: ${c.count}`).join(", ")
      : "Belum ada data terverifikasi";
  const distText =
    districtCounts.length > 0
      ? districtCounts.map((d) => `${d.name}: ${d.count}`).join(", ")
      : "Belum ada sebaran kecamatan";

  const focusLines: string[] = [];
  if (matchedDistrictName) {
    const found = districtCounts.find(
      (d) => d.name.toLowerCase() === matchedDistrictName.toLowerCase()
    );
    focusLines.push(
      `Jumlah usaha terverifikasi di Kecamatan ${matchedDistrictName}: ${
        found?.count ?? 0
      }`
    );
  }
  if (matchedVillageName) {
    focusLines.push(`Desa/Kelurahan terdeteksi: ${matchedVillageName}`);
  }

  return [
    `Total usaha/lembaga terverifikasi (APPROVED): ${approvedCount}`,
    `Cakupan resmi Sidoarjo: 18 Kecamatan, ${SIDOARJO_DESA_COUNT} Desa, ${SIDOARJO_KELURAHAN_COUNT} Kelurahan (total ${SIDOARJO_VILLAGES_MASTER.length} wilayah)`,
    `Sebaran per kategori: ${catText}`,
    `Sebaran per kecamatan: ${distText}`,
    ...focusLines,
  ].join("\n");
}

/**
 * Mengambil detail kartu usaha terbaru dari tabel public.businesses untuk daftar ID
 * hasil retrieval RAG dengan menjaga urutan relevansi.
 */
export async function hydrateBusinessesByIds(
  ids: string[]
): Promise<ChatBusinessSuggestion[]> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 4);
  if (uniqueIds.length === 0 || !isSupabaseConfigured()) return [];

  try {
    const db = isSupabaseServiceRoleConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();

    const { data, error } = await db
      .from("businesses")
      .select(BUSINESS_PUBLIC_JOIN_SELECT)
      .in("id", uniqueIds)
      .eq("status", "APPROVED");

    if (error || !data) return [];

    const byId = new Map<string, ChatBusinessSuggestion>();
    for (const row of data) {
      const mapped = mapDbRowToSuggestion(row as unknown as Record<string, unknown>);
      byId.set(mapped.id, mapped);
    }

    return uniqueIds
      .map((id) => byId.get(id))
      .filter((x): x is ChatBusinessSuggestion => Boolean(x));
  } catch {
    return [];
  }
}
