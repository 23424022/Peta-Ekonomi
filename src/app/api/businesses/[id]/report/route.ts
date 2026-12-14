import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { businessReportSchema } from "@/lib/validations/business";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError(
      "VALIDATION_ERROR",
      "Pelaporan hanya tersedia untuk data usaha yang sudah tersimpan di database.",
      400
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format permintaan harus JSON.", 400);
  }

  const parsed = businessReportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data laporan tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const { supabase, user } = auth.context;
  const { data: business } = await supabase
    .from("businesses")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  if (!business) {
    return jsonError("NOT_FOUND", "Usaha tidak ditemukan.", 404);
  }

  const { data: report, error } = await supabase
    .from("business_reports")
    .insert({
      business_id: id,
      reporter_id: user.id,
      report_type: parsed.data.report_type,
      description: parsed.data.description,
    })
    .select("id, business_id, report_type, description, status, created_at")
    .single();

  if (error) {
    if (isMissingExtendedSchemaError(error)) {
      return jsonError(
        "INTERNAL_ERROR",
        "Fitur pelaporan sedang menunggu penerapan migrasi database 006_lpnu_development.sql.",
        503
      );
    }
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal menyimpan laporan pembaruan usaha.",
      500
    );
  }

  if (isSupabaseServiceRoleConfigured()) {
    const admin = createSupabaseAdminClient();
    await admin.from("activity_logs").insert({
      actor_id: user.id,
      action: "BUSINESS_REPORT_SUBMITTED",
      entity_type: "business_reports",
      entity_id: report.id,
      metadata: {
        business_id: id,
        business_name: business.name,
        report_type: parsed.data.report_type,
      },
    });
  }

  return jsonSuccess(report, undefined, 201);
}
