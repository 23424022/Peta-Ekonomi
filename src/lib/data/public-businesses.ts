import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import type { NavbarUserSummary } from "@/components/layout/FloatingGlassNavbar";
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
  Category,
  District,
  PublicBusinessDetail,
  PublicBusinessMapItem,
  UserRole,
} from "@/types/database";

export interface HomepageStats {
  totalBusinesses: number;
  totalDistricts: number;
  totalDesa: number;
  totalKelurahan: number;
  totalVillages: number;
  totalCategories: number;
  isPrototypeMode: boolean;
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
      businessCount: PROTOTYPE_MAP_ITEMS.filter(
        (b) => b.category.slug === cat.slug
      ).length,
    })
  );

  return {
    stats: {
      totalBusinesses: PROTOTYPE_MAP_ITEMS.length,
      totalDistricts: 18,
      totalDesa: SIDOARJO_DESA_COUNT,
      totalKelurahan: SIDOARJO_KELURAHAN_COUNT,
      totalVillages: SIDOARJO_TOTAL_VILLAGES,
      totalCategories: PROTOTYPE_CATEGORIES.length,
      isPrototypeMode: true,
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
        approvedCategoryIdsRes,
        recommendedRes,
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
          .select("category_id")
          .eq("status", "APPROVED"),
        supabase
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
          .limit(24),
      ]);

      const categoryCounts = new Map<string, number>();
      for (const row of approvedCategoryIdsRes.data ?? []) {
        categoryCounts.set(
          row.category_id,
          (categoryCounts.get(row.category_id) ?? 0) + 1
        );
      }

      const categories: HomepageCategoryItem[] = (categoriesRes.data ?? []).map(
        (cat) => ({
          ...cat,
          businessCount: categoryCounts.get(cat.id) ?? 0,
        })
      );

      const recommendedBusinesses: PublicBusinessMapItem[] = (
        recommendedRes.data ?? []
      ).map((row) => {
        const photos = Array.isArray(row.photos)
          ? [...row.photos].sort((a, b) => a.sort_order - b.sort_order)
          : [];
        const cat = Array.isArray(row.category) ? row.category[0] : row.category;
        const dist = Array.isArray(row.district) ? row.district[0] : row.district;
        const vil = Array.isArray(row.village) ? row.village[0] : row.village;

        return {
          id: row.id,
          name: row.name,
          category: cat,
          district: dist,
          village: vil,
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          nu_affiliation: row.nu_affiliation,
          primary_photo_url: photos[0]?.public_url ?? null,
          short_description: row.description,
        };
      });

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
            businessCount: PROTOTYPE_MAP_ITEMS.filter(
              (b) => b.category.slug === cat.slug
            ).length,
          })
        );

        return {
          stats: {
            totalBusinesses: PROTOTYPE_MAP_ITEMS.length,
            totalDistricts: distCountRes.count || 18,
            totalDesa: desaCountRes.count || SIDOARJO_DESA_COUNT,
            totalKelurahan: kelCountRes.count || SIDOARJO_KELURAHAN_COUNT,
            totalVillages: vilCountRes.count || SIDOARJO_TOTAL_VILLAGES,
            totalCategories: fallbackCategories.length || PROTOTYPE_CATEGORIES.length,
            isPrototypeMode: true,
          },
          categories: fallbackCategories,
          recommendedBusinesses: PROTOTYPE_MAP_ITEMS.slice(0, 6),
          heroMapBusinesses: PROTOTYPE_MAP_ITEMS,
        };
      }

      return {
        stats: {
          totalBusinesses: bizCountRes.count ?? 0,
          totalDistricts: distCountRes.count || 18,
          totalDesa: desaCountRes.count || SIDOARJO_DESA_COUNT,
          totalKelurahan: kelCountRes.count || SIDOARJO_KELURAHAN_COUNT,
          totalVillages: vilCountRes.count || SIDOARJO_TOTAL_VILLAGES,
          totalCategories: categories.length || 10,
          isPrototypeMode: false,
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
}

const getCachedMapBootstrapData = unstable_cache(
  async (): Promise<PublicMapBootstrapData> => {
    try {
      const supabase = createSupabasePublicReadClient();

      const [totalAnyStatusRes, districtsRes, categoriesRes, businessesRes] =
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
            .limit(200),
        ]);

      const initialBusinesses: PublicBusinessMapItem[] = (
        businessesRes.data ?? []
      ).map((row) => {
        const photos = Array.isArray(row.photos)
          ? [...row.photos].sort((a, b) => a.sort_order - b.sort_order)
          : [];
        const cat = Array.isArray(row.category) ? row.category[0] : row.category;
        const dist = Array.isArray(row.district) ? row.district[0] : row.district;
        const vil = Array.isArray(row.village) ? row.village[0] : row.village;

        return {
          id: row.id,
          name: row.name,
          category: cat,
          district: dist,
          village: vil,
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          nu_affiliation: row.nu_affiliation,
          primary_photo_url: photos[0]?.public_url ?? null,
          short_description: row.description,
        };
      });

      const hasAnyDatabaseRecords = (totalAnyStatusRes.count ?? 0) > 0;

      if (!hasAnyDatabaseRecords && initialBusinesses.length === 0) {
        return {
          districts: PROTOTYPE_DISTRICTS,
          categories: PROTOTYPE_CATEGORIES,
          initialBusinesses: PROTOTYPE_MAP_ITEMS,
          isPrototypeMode: true,
        };
      }

      return {
        districts: (districtsRes.data ?? []).map((d) => ({
          ...d,
          center_lat: Number(d.center_lat),
          center_lng: Number(d.center_lng),
        })),
        categories: categoriesRes.data ?? [],
        initialBusinesses,
        isPrototypeMode: false,
      };
    } catch {
      return {
        districts: PROTOTYPE_DISTRICTS,
        categories: PROTOTYPE_CATEGORIES,
        initialBusinesses: PROTOTYPE_MAP_ITEMS,
        isPrototypeMode: true,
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
    };
  }

  return getCachedMapBootstrapData();
}

const getCachedBusinessDetailByUuid = unstable_cache(
  async (id: string): Promise<PublicBusinessDetail | null> => {
    try {
      const supabase = createSupabasePublicReadClient();
      const { data, error } = await supabase
        .from("businesses")
        .select(
          `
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
          `
        )
        .eq("id", id)
        .eq("status", "APPROVED")
        .single();

      if (error || !data) {
        return null;
      }

      const cat = Array.isArray(data.category) ? data.category[0] : data.category;
      const dist = Array.isArray(data.district) ? data.district[0] : data.district;
      const vil = Array.isArray(data.village) ? data.village[0] : data.village;
      const photos = Array.isArray(data.photos)
        ? [...data.photos].sort((a, b) => a.sort_order - b.sort_order)
        : [];

      return {
        ...data,
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        category: cat,
        district: {
          ...dist,
          center_lat: Number(dist.center_lat),
          center_lng: Number(dist.center_lng),
        },
        village: vil,
        photos,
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
