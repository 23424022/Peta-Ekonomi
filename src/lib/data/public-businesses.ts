import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import type { NavbarUserSummary } from "@/components/layout/FloatingGlassNavbar";
import {
  getSubcategoriesForCategory,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
import {
  PROTOTYPE_BUSINESS_DETAILS,
  PROTOTYPE_CATEGORIES,
  PROTOTYPE_DISTRICTS,
  PROTOTYPE_MAP_ITEMS,
} from "@/lib/data/prototype-businesses";
import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_TOTAL_VILLAGES,
} from "@/lib/data/sidoarjo-villages";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  BusinessScale,
  Category,
  District,
  EmployeeCountRange,
  InstitutionalAffiliation,
  LegalStatus,
  ManagerRole,
  PartnershipNeed,
  PublicBusinessDetail,
  PublicBusinessMapItem,
  TargetMarket,
  UserRole,
} from "@/types/database";

export interface HomepageStats {
  totalBusinesses: number;
  officialBusinessesCount: number;
  simulationCount: number;
  hasSimulationData: boolean;
  totalDistricts: number;
  totalDesa: number;
  totalKelurahan: number;
  totalVillages: number;
  totalCategories: number;
  isPrototypeMode: boolean;
  updatedAt: string;
}

export interface HomepageCategoryItem extends Category {
  businessCount: number;
}

export interface PublicHomepageData {
  stats: HomepageStats;
  categories: HomepageCategoryItem[];
  recommendedBusinesses: PublicBusinessMapItem[];
  heroMapBusinesses: PublicBusinessMapItem[];
}

export const PUBLIC_BUSINESSES_CACHE_TAG = "public-businesses";

export function revalidatePublicBusinessData(businessId?: string) {
  try {
    revalidateTag(PUBLIC_BUSINESSES_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/peta");
    revalidatePath("/statistik");
    revalidatePath("/jaringan");
    if (businessId) {
      revalidatePath(`/usaha/${businessId}`);
    }
  } catch {
    // Abaikan jika dipanggil di luar konteks request Next.js
  }
}

function createSupabasePublicReadClient() {
  if (isSupabaseServiceRoleConfigured()) {
    return createSupabaseAdminClient();
  }
  const { url, anonKey } = getSupabasePublicEnv();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getPrototypeHomepageData(): PublicHomepageData {
  const categoriesWithCount: HomepageCategoryItem[] = PROTOTYPE_CATEGORIES.map(
    (cat) => ({
      ...cat,
      subcategories: getSubcategoriesForCategory(cat.slug, cat.subcategories),
      businessCount: PROTOTYPE_MAP_ITEMS.filter(
        (b) => b.category.slug === cat.slug
      ).length,
    })
  );

  return {
    stats: {
      totalBusinesses: PROTOTYPE_MAP_ITEMS.length,
      officialBusinessesCount: 0,
      simulationCount: PROTOTYPE_MAP_ITEMS.length,
      hasSimulationData: true,
      totalDistricts: 18,
      totalDesa: SIDOARJO_DESA_COUNT,
      totalKelurahan: SIDOARJO_KELURAHAN_COUNT,
      totalVillages: SIDOARJO_TOTAL_VILLAGES,
      totalCategories: PROTOTYPE_CATEGORIES.length,
      isPrototypeMode: true,
      updatedAt: new Date().toISOString(),
    },
    categories: categoriesWithCount,
    recommendedBusinesses: PROTOTYPE_MAP_ITEMS.slice(0, 6),
    heroMapBusinesses: PROTOTYPE_MAP_ITEMS,
  };
}

export const getOptionalNavbarUser = cache(
  async (): Promise<NavbarUserSummary | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    try {
      const cookieStore = await cookies();
      const hasAuthCookie = cookieStore
        .getAll()
        .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

      if (!hasAuthCookie) {
        return null;
      }

      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return null;

      let profile: { full_name: string; role: string } | null = null;
      try {
        const admin = createSupabaseAdminClient();
        const { data } = await admin
          .from("users")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle();
        profile = data;
      } catch {
        const { data } = await supabase
          .from("users")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle();
        profile = data;
      }

      if (!profile) {
        return {
          fullName:
            (user.user_metadata?.full_name as string | undefined) ??
            user.email?.split("@")[0] ??
            "Warga NU",
          role: "USER",
        };
      }

      return {
        fullName: profile.full_name,
        role: profile.role as UserRole,
      };
    } catch {
      return null;
    }
  }
);

function mapPublicBusinessRow(row: Record<string, unknown>): PublicBusinessMapItem {
  const rawPhotos = Array.isArray(row.photos) ? row.photos : [];
  const photos = [...rawPhotos].sort(
    (a: { sort_order?: number }, b: { sort_order?: number }) =>
      (a.sort_order ?? 99) - (b.sort_order ?? 99)
  );
  const cat = (Array.isArray(row.category)
    ? row.category[0]
    : row.category) as PublicBusinessMapItem["category"];
  const dist = (Array.isArray(row.district)
    ? row.district[0]
    : row.district) as PublicBusinessMapItem["district"];
  const vil = (Array.isArray(row.village)
    ? row.village[0]
    : row.village) as PublicBusinessMapItem["village"];

  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    category: cat,
    district: dist,
    village: vil,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    nu_affiliation: row.nu_affiliation as PublicBusinessMapItem["nu_affiliation"],
    primary_photo_url:
      (photos[0] as { public_url?: string } | undefined)?.public_url ?? null,
    short_description: String(row.description ?? ""),
    subcategory: row.subcategory ? String(row.subcategory) : null,
    business_scale: (row.business_scale as BusinessScale | null) ?? null,
    institutional_affiliation:
      (row.institutional_affiliation as InstitutionalAffiliation | null) ?? null,
    institution_name: row.institution_name ? String(row.institution_name) : null,
    partnership_needs: Array.isArray(row.partnership_needs)
      ? (row.partnership_needs as PartnershipNeed[])
      : [],
    partnership_note: row.partnership_note ? String(row.partnership_note) : null,
    legal_statuses: Array.isArray(row.legal_statuses)
      ? (row.legal_statuses as LegalStatus[])
      : [],
    is_simulation: Boolean(row.is_simulation ?? false),
  };
}

const BUSINESS_PUBLIC_MAP_SELECT_EXT = `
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

const BUSINESS_PUBLIC_MAP_SELECT_BASE = `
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

const getCachedHomepageData = unstable_cache(
  async (): Promise<PublicHomepageData> => {
    try {
      const supabase = createSupabasePublicReadClient();

      const [
        totalAnyStatusRes,
        bizCountRes,
        distCountRes,
        vilCountRes,
        desaCountRes,
        kelCountRes,
        categoriesRes,
        approvedMetaRes,
        recommendedExtRes,
      ] = await Promise.all([
        supabase.from("businesses").select("id", { count: "exact", head: true }),
        supabase
          .from("businesses")
          .select("id", { count: "exact", head: true })
          .eq("status", "APPROVED"),
        supabase.from("districts").select("id", { count: "exact", head: true }),
        supabase.from("villages").select("id", { count: "exact", head: true }),
        supabase
          .from("villages")
          .select("id", { count: "exact", head: true })
          .eq("type", "DESA"),
        supabase
          .from("villages")
          .select("id", { count: "exact", head: true })
          .eq("type", "KELURAHAN"),
        supabase
          .from("categories")
          .select("id, name, slug, icon_name, marker_color, sort_order, is_active")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("businesses")
          .select("category_id, is_simulation")
          .eq("status", "APPROVED"),
        supabase
          .from("businesses")
          .select(BUSINESS_PUBLIC_MAP_SELECT_EXT)
          .eq("status", "APPROVED")
          .order("verified_at", { ascending: false, nullsFirst: false })
          .limit(24),
      ]);

      let approvedRows = approvedMetaRes.data as Array<{
        category_id: string;
        is_simulation?: boolean;
      }> | null;

      if (approvedMetaRes.error && isMissingExtendedSchemaError(approvedMetaRes.error)) {
        const fallbackMeta = await supabase
          .from("businesses")
          .select("category_id")
          .eq("status", "APPROVED");
        approvedRows = (fallbackMeta.data ?? []).map((r) => ({
          ...r,
          is_simulation: false,
        }));
      }

      let recommendedRows = recommendedExtRes.data as unknown as Record<string, unknown>[] | null;
      if (recommendedExtRes.error && isMissingExtendedSchemaError(recommendedExtRes.error)) {
        const fallbackRec = await supabase
          .from("businesses")
          .select(BUSINESS_PUBLIC_MAP_SELECT_BASE)
          .eq("status", "APPROVED")
          .order("verified_at", { ascending: false, nullsFirst: false })
          .limit(24);
        recommendedRows = (fallbackRec.data ?? []) as unknown as Record<string, unknown>[];
      }

      const categoryCounts = new Map<string, number>();
      let simulationCount = 0;
      let officialCount = 0;

      for (const row of approvedRows ?? []) {
        if (row.is_simulation) {
          simulationCount += 1;
        } else {
          officialCount += 1;
          categoryCounts.set(
            row.category_id,
            (categoryCounts.get(row.category_id) ?? 0) + 1
          );
        }
      }

      const categories: HomepageCategoryItem[] = (categoriesRes.data ?? []).map(
        (cat) => ({
          ...cat,
          subcategories: getSubcategoriesForCategory(cat.slug),
          businessCount: categoryCounts.get(cat.id) ?? 0,
        })
      );

      const recommendedBusinesses = (recommendedRows ?? []).map(mapPublicBusinessRow);
      const hasAnyDatabaseRecords = (totalAnyStatusRes.count ?? 0) > 0;

      if (
        !hasAnyDatabaseRecords &&
        ((bizCountRes.count ?? 0) === 0 || recommendedBusinesses.length === 0)
      ) {
        const baseCategories =
          categoriesRes.data && categoriesRes.data.length > 0
            ? categoriesRes.data
            : PROTOTYPE_CATEGORIES;

        const fallbackCategories: HomepageCategoryItem[] = baseCategories.map(
          (cat) => ({
            ...cat,
            subcategories: getSubcategoriesForCategory(cat.slug),
            businessCount: PROTOTYPE_MAP_ITEMS.filter(
              (b) => b.category.slug === cat.slug
            ).length,
          })
        );

        return {
          stats: {
            totalBusinesses: PROTOTYPE_MAP_ITEMS.length,
            officialBusinessesCount: 0,
            simulationCount: PROTOTYPE_MAP_ITEMS.length,
            hasSimulationData: true,
            totalDistricts: distCountRes.count || 18,
            totalDesa: Math.max(desaCountRes.count ?? 0, SIDOARJO_DESA_COUNT),
            totalKelurahan: Math.max(kelCountRes.count ?? 0, SIDOARJO_KELURAHAN_COUNT),
            totalVillages: Math.max(vilCountRes.count ?? 0, SIDOARJO_TOTAL_VILLAGES),
            totalCategories: fallbackCategories.length || PROTOTYPE_CATEGORIES.length,
            isPrototypeMode: true,
            updatedAt: new Date().toISOString(),
          },
          categories: fallbackCategories,
          recommendedBusinesses: PROTOTYPE_MAP_ITEMS.slice(0, 6),
          heroMapBusinesses: PROTOTYPE_MAP_ITEMS,
        };
      }

      return {
        stats: {
          totalBusinesses: officialCount,
          officialBusinessesCount: officialCount,
          simulationCount,
          hasSimulationData: simulationCount > 0,
          totalDistricts: distCountRes.count || 18,
          totalDesa: Math.max(desaCountRes.count ?? 0, SIDOARJO_DESA_COUNT),
          totalKelurahan: Math.max(kelCountRes.count ?? 0, SIDOARJO_KELURAHAN_COUNT),
          totalVillages: Math.max(vilCountRes.count ?? 0, SIDOARJO_TOTAL_VILLAGES),
          totalCategories: categories.length || 14,
          isPrototypeMode: false,
          updatedAt: new Date().toISOString(),
        },
        categories,
        recommendedBusinesses: recommendedBusinesses.slice(0, 6),
        heroMapBusinesses: recommendedBusinesses,
      };
    } catch {
      return getPrototypeHomepageData();
    }
  },
  ["public-homepage-data"],
  { revalidate: 30, tags: [PUBLIC_BUSINESSES_CACHE_TAG] }
);

export async function getPublicHomepageData(): Promise<PublicHomepageData> {
  if (!isSupabaseConfigured()) {
    return getPrototypeHomepageData();
  }

  return getCachedHomepageData();
}

export interface PublicMapBootstrapData {
  districts: District[];
  categories: Category[];
  initialBusinesses: PublicBusinessMapItem[];
  isPrototypeMode: boolean;
  hasSimulationData: boolean;
  simulationCount: number;
}

const getCachedMapBootstrapData = unstable_cache(
  async (): Promise<PublicMapBootstrapData> => {
    try {
      const supabase = createSupabasePublicReadClient();

      const [totalAnyStatusRes, districtsRes, categoriesRes, businessesExtRes] =
        await Promise.all([
          supabase.from("businesses").select("id", { count: "exact", head: true }),
          supabase
            .from("districts")
            .select("id, code, name, center_lat, center_lng")
            .order("code", { ascending: true }),
          supabase
            .from("categories")
            .select("id, name, slug, icon_name, marker_color, sort_order, is_active")
            .eq("is_active", true)
            .order("sort_order", { ascending: true }),
          supabase
            .from("businesses")
            .select(BUSINESS_PUBLIC_MAP_SELECT_EXT)
            .eq("status", "APPROVED")
            .order("verified_at", { ascending: false, nullsFirst: false })
            .limit(200),
        ]);

      let bizRows = businessesExtRes.data as unknown as Record<string, unknown>[] | null;
      if (businessesExtRes.error && isMissingExtendedSchemaError(businessesExtRes.error)) {
        const fallbackRes = await supabase
          .from("businesses")
          .select(BUSINESS_PUBLIC_MAP_SELECT_BASE)
          .eq("status", "APPROVED")
          .order("verified_at", { ascending: false, nullsFirst: false })
          .limit(200);
        bizRows = (fallbackRes.data ?? []) as unknown as Record<string, unknown>[];
      }

      const initialBusinesses = (bizRows ?? []).map(mapPublicBusinessRow);
      const simulationCount = initialBusinesses.filter((b) => b.is_simulation).length;
      const hasAnyDatabaseRecords = (totalAnyStatusRes.count ?? 0) > 0;

      if (!hasAnyDatabaseRecords && initialBusinesses.length === 0) {
        return {
          districts: PROTOTYPE_DISTRICTS,
          categories: PROTOTYPE_CATEGORIES,
          initialBusinesses: PROTOTYPE_MAP_ITEMS,
          isPrototypeMode: true,
          hasSimulationData: true,
          simulationCount: PROTOTYPE_MAP_ITEMS.length,
        };
      }

      return {
        districts: (districtsRes.data ?? []).map((d) => ({
          ...d,
          center_lat: Number(d.center_lat),
          center_lng: Number(d.center_lng),
        })),
        categories: (categoriesRes.data ?? []).map((c) => ({
          ...c,
          subcategories: getSubcategoriesForCategory(c.slug),
        })),
        initialBusinesses,
        isPrototypeMode: false,
        hasSimulationData: simulationCount > 0,
        simulationCount,
      };
    } catch {
      return {
        districts: PROTOTYPE_DISTRICTS,
        categories: PROTOTYPE_CATEGORIES,
        initialBusinesses: PROTOTYPE_MAP_ITEMS,
        isPrototypeMode: true,
        hasSimulationData: true,
        simulationCount: PROTOTYPE_MAP_ITEMS.length,
      };
    }
  },
  ["public-map-bootstrap-data"],
  { revalidate: 30, tags: [PUBLIC_BUSINESSES_CACHE_TAG] }
);

export async function getPublicMapBootstrapData(): Promise<PublicMapBootstrapData> {
  if (!isSupabaseConfigured()) {
    return {
      districts: PROTOTYPE_DISTRICTS,
      categories: PROTOTYPE_CATEGORIES,
      initialBusinesses: PROTOTYPE_MAP_ITEMS,
      isPrototypeMode: true,
      hasSimulationData: true,
      simulationCount: PROTOTYPE_MAP_ITEMS.length,
    };
  }

  return getCachedMapBootstrapData();
}

const BUSINESS_PUBLIC_DETAIL_SELECT_EXT = `
  id,
  owner_id,
  name,
  owner_name,
  address_street,
  regency,
  latitude,
  longitude,
  whatsapp_number,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  social_media_links,
  google_maps_url,
  served_events,
  status,
  verified_at,
  subcategory,
  established_year,
  business_scale,
  scale_basis,
  institutional_affiliation,
  manager_role,
  institution_name,
  products_summary,
  production_capacity,
  target_market,
  employee_count_range,
  legal_statuses,
  partnership_needs,
  partnership_note,
  show_whatsapp_public,
  show_employee_public,
  is_simulation,
  last_data_confirmed_at,
  category:categories!inner(id, name, slug, icon_name, marker_color, sort_order, is_active),
  district:districts!inner(id, code, name, center_lat, center_lng),
  village:villages!inner(id, district_id, name, type),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at)
`;

const BUSINESS_PUBLIC_DETAIL_SELECT_BASE = `
  id,
  owner_id,
  name,
  owner_name,
  address_street,
  regency,
  latitude,
  longitude,
  whatsapp_number,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  social_media_links,
  google_maps_url,
  served_events,
  status,
  verified_at,
  category:categories!inner(id, name, slug, icon_name, marker_color, sort_order, is_active),
  district:districts!inner(id, code, name, center_lat, center_lng),
  village:villages!inner(id, district_id, name, type),
  photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at)
`;

const getCachedBusinessDetailByUuid = unstable_cache(
  async (id: string): Promise<PublicBusinessDetail | null> => {
    try {
      const supabase = createSupabasePublicReadClient();
      let { data, error } = await supabase
        .from("businesses")
        .select(BUSINESS_PUBLIC_DETAIL_SELECT_EXT)
        .eq("id", id)
        .eq("status", "APPROVED")
        .single();

      if (error && isMissingExtendedSchemaError(error)) {
        const fallback = await supabase
          .from("businesses")
          .select(BUSINESS_PUBLIC_DETAIL_SELECT_BASE)
          .eq("id", id)
          .eq("status", "APPROVED")
          .single();
        data = fallback.data as typeof data;
        error = fallback.error;
      }

      if (error || !data) {
        return null;
      }

      const raw = data as unknown as Record<string, unknown>;
      const cat = (Array.isArray(raw.category) ? raw.category[0] : raw.category) as Category;
      const dist = (Array.isArray(raw.district) ? raw.district[0] : raw.district) as District;
      const vil = (Array.isArray(raw.village)
        ? raw.village[0]
        : raw.village) as PublicBusinessDetail["village"];
      const rawPhotos = Array.isArray(raw.photos) ? raw.photos : [];
      const photos = [...rawPhotos].sort(
        (a: { sort_order?: number }, b: { sort_order?: number }) =>
          (a.sort_order ?? 99) - (b.sort_order ?? 99)
      ) as PublicBusinessDetail["photos"];

      const showWhatsappPublic =
        typeof raw.show_whatsapp_public === "boolean"
          ? raw.show_whatsapp_public
          : true;
      const showEmployeePublic =
        typeof raw.show_employee_public === "boolean"
          ? raw.show_employee_public
          : true;

      return {
        id: String(raw.id),
        owner_id: String(raw.owner_id),
        name: String(raw.name),
        owner_name: String(raw.owner_name),
        address_street: String(raw.address_street),
        regency: String(raw.regency ?? "Kabupaten Sidoarjo"),
        latitude: Number(raw.latitude),
        longitude: Number(raw.longitude),
        // Hormati kontrol privasi pemilik: jangan kirim nomor WhatsApp ke publik jika dinonaktifkan
        whatsapp_number: showWhatsappPublic
          ? String(raw.whatsapp_number ?? "")
          : "",
        description: String(raw.description ?? ""),
        nu_affiliation: raw.nu_affiliation as PublicBusinessDetail["nu_affiliation"],
        operational_hours: raw.operational_hours
          ? String(raw.operational_hours)
          : null,
        price_range: raw.price_range ? String(raw.price_range) : null,
        social_media_links:
          (raw.social_media_links as Record<string, string>) ?? {},
        google_maps_url: raw.google_maps_url
          ? String(raw.google_maps_url)
          : null,
        served_events: Array.isArray(raw.served_events)
          ? (raw.served_events as PublicBusinessDetail["served_events"])
          : [],
        status: raw.status as PublicBusinessDetail["status"],
        verified_at: raw.verified_at ? String(raw.verified_at) : null,
        category: cat,
        district: {
          ...dist,
          center_lat: Number(dist.center_lat),
          center_lng: Number(dist.center_lng),
        },
        village: vil,
        photos,
        subcategory: raw.subcategory ? String(raw.subcategory) : null,
        established_year:
          typeof raw.established_year === "number" ? raw.established_year : null,
        business_scale: (raw.business_scale as BusinessScale | null) ?? null,
        scale_basis: raw.scale_basis ? String(raw.scale_basis) : null,
        institutional_affiliation:
          (raw.institutional_affiliation as InstitutionalAffiliation | null) ??
          null,
        manager_role: (raw.manager_role as ManagerRole | null) ?? null,
        institution_name: raw.institution_name
          ? String(raw.institution_name)
          : null,
        products_summary: raw.products_summary
          ? String(raw.products_summary)
          : null,
        production_capacity: raw.production_capacity
          ? String(raw.production_capacity)
          : null,
        target_market: (raw.target_market as TargetMarket | null) ?? null,
        employee_count_range: showEmployeePublic
          ? ((raw.employee_count_range as EmployeeCountRange | null) ?? null)
          : null,
        legal_statuses: Array.isArray(raw.legal_statuses)
          ? (raw.legal_statuses as LegalStatus[])
          : [],
        partnership_needs: Array.isArray(raw.partnership_needs)
          ? (raw.partnership_needs as PartnershipNeed[])
          : [],
        partnership_note: raw.partnership_note
          ? String(raw.partnership_note)
          : null,
        show_whatsapp_public: showWhatsappPublic,
        show_employee_public: showEmployeePublic,
        is_simulation: Boolean(raw.is_simulation ?? false),
        last_data_confirmed_at: raw.last_data_confirmed_at
          ? String(raw.last_data_confirmed_at)
          : null,
      };
    } catch {
      return null;
    }
  },
  ["public-business-detail"],
  { revalidate: 30, tags: [PUBLIC_BUSINESSES_CACHE_TAG] }
);

export async function getPublicBusinessDetail(
  id: string
): Promise<PublicBusinessDetail | null> {
  if (!isSupabaseConfigured()) {
    return PROTOTYPE_BUSINESS_DETAILS.find((b) => b.id === id) ?? null;
  }

  // Cegah query ke Supabase jika ID bukan UUID valid
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) {
    return PROTOTYPE_BUSINESS_DETAILS.find((b) => b.id === id) ?? null;
  }

  return getCachedBusinessDetailByUuid(id);
}
