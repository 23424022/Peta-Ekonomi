import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

const VALID_ROLES = new Set(["USER", "PEMILIK_USAHA", "ADMIN"]);

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role")?.trim();
  const q = searchParams.get("q")?.trim();
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? "25");

  const page = Number.isFinite(rawPage) ? Math.max(Math.trunc(rawPage), 1) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
    : 25;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  let query = admin
    .from("users")
    .select(
      "id, email, full_name, whatsapp_number, role, avatar_url, is_active, created_at, updated_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (role && VALID_ROLES.has(role)) {
    query = query.eq("role", role);
  }
  if (q && q.length > 0) {
    const escaped = q.replace(/[%_,]/g, "");
    if (escaped.length > 0) {
      query = query.or(
        `full_name.ilike.%${escaped}%,email.ilike.%${escaped}%,whatsapp_number.ilike.%${escaped}%`
      );
    }
  }

  const { data: users, error, count } = await query;

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat daftar pengguna.",
      500
    );
  }

  const userIds = (users ?? []).map((u) => u.id);
  const businessCountMap = new Map<string, number>();

  if (userIds.length > 0) {
    const { data: ownedRows } = await admin
      .from("businesses")
      .select("owner_id")
      .in("owner_id", userIds);

    for (const row of ownedRows ?? []) {
      businessCountMap.set(
        row.owner_id,
        (businessCountMap.get(row.owner_id) ?? 0) + 1
      );
    }
  }

  const items = (users ?? []).map((u) => ({
    ...u,
    business_count: businessCountMap.get(u.id) ?? 0,
  }));

  return jsonSuccess(items, {
    total: count ?? items.length,
    page,
    limit,
  });
}
