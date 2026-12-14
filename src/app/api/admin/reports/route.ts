import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAdmin,
} from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { resolveBusinessReportSchema } from "@/lib/validations/business";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim();

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  let query = db
    .from("business_reports")
    .select(
      `
      id,
      business_id,
      reporter_id,
      report_type,
      description,
      status,
      admin_note,
      resolved_by,
      resolved_at,
      created_at,
      business:businesses(id, name, status),
      reporter:users!business_reports_reporter_id_fkey(id, full_name, email)
      `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (status && ["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"].includes(status)) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    if (isMissingExtendedSchemaError(error)) {
      return jsonSuccess([], { total: 0 });
    }
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat daftar laporan warga.",
      500
    );
  }

  const items = (data ?? []).map((row) => ({
    ...row,
    business: Array.isArray(row.business) ? row.business[0] ?? null : row.business,
    reporter: Array.isArray(row.reporter) ? row.reporter[0] ?? null : row.reporter,
  }));

  return jsonSuccess(items, { total: items.length });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format permintaan harus JSON.", 400);
  }

  const parsed = resolveBusinessReportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data tindak lanjut laporan tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const { data: updated, error } = await db
    .from("business_reports")
    .update({
      status: parsed.data.status,
      admin_note: parsed.data.admin_note?.trim() || null,
      resolved_by: auth.context.user.id,
      resolved_at:
        parsed.data.status === "RESOLVED" || parsed.data.status === "DISMISSED"
          ? new Date().toISOString()
          : null,
    })
    .eq("id", parsed.data.report_id)
    .select("id, business_id, status, admin_note, resolved_at")
    .single();

  if (error || !updated) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memperbarui status laporan.",
      500
    );
  }

  await db.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "BUSINESS_REPORT_UPDATED",
    entity_type: "business_reports",
    entity_id: updated.id,
    metadata: {
      business_id: updated.business_id,
      status: updated.status,
      admin_note: updated.admin_note,
    },
  });

  return jsonSuccess(updated);
}
