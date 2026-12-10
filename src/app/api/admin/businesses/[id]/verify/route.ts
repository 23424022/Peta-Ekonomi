import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAdmin,
} from "@/lib/auth/guards";
import { revalidatePublicBusinessData } from "@/lib/data/public-businesses";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";
import { buildVerificationStatusEmail } from "@/lib/notifications/email";
import { safeSyncBusinessRag } from "@/lib/rag/ingest";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { BUSINESS_STATUS_LABELS } from "@/lib/utils";
import { verifyBusinessSchema } from "@/lib/validations/business";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = verifyBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Keputusan verifikasi tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const { supabase, user } = auth.context;
  const adminClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : supabase;

  const { data: business, error: fetchErr } = await adminClient
    .from("businesses")
    .select(
      "id, owner_id, name, status, owner:users!businesses_owner_id_fkey(id, email, full_name)"
    )
    .eq("id", id)
    .single();

  if (fetchErr || !business) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  const { decision, note } = parsed.data;
  const trimmedNote = note?.trim() || null;

  const { data: updated, error: updateErr } = await adminClient
    .from("businesses")
    .update({
      status: decision,
      latest_review_note: trimmedNote,
      verified_at: decision === "APPROVED" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("id, name, status, latest_review_note, verified_at, updated_at")
    .single();

  if (updateErr || !updated) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memperbarui status verifikasi usaha.",
      500
    );
  }

  // Catat ke verification_logs & activity_logs
  await Promise.all([
    adminClient.from("verification_logs").insert({
      business_id: id,
      actor_id: user.id,
      old_status: business.status,
      new_status: decision,
      note:
        trimmedNote ??
        `Status diubah menjadi ${BUSINESS_STATUS_LABELS[decision]} oleh Admin.`,
    }),
    adminClient.from("activity_logs").insert({
      actor_id: user.id,
      action: `VERIFY_${decision}`,
      entity_type: "businesses",
      entity_id: id,
      metadata: {
        business_name: business.name,
        old_status: business.status,
        new_status: decision,
        note: trimmedNote,
      },
    }),
  ]);

  // Kirim notifikasi 3 kanal ke pemilik usaha
  const ownerObj = Array.isArray(business.owner)
    ? business.owner[0]
    : business.owner;

  if (ownerObj?.id) {
    const statusLabel = BUSINESS_STATUS_LABELS[decision];
    const emailTemplate = buildVerificationStatusEmail({
      ownerName: ownerObj.full_name,
      businessName: business.name,
      businessId: business.id,
      status: decision,
      note: trimmedNote,
    });

    await dispatchUserNotification({
      userId: ownerObj.id,
      type: `BUSINESS_${decision}`,
      title: `Status Usaha: ${statusLabel}`,
      body: trimmedNote
        ? `Usaha "${business.name}" berstatus ${statusLabel}. Catatan: ${trimmedNote}`
        : `Usaha "${business.name}" telah diperbarui menjadi ${statusLabel}.`,
      linkUrl:
        decision === "APPROVED"
          ? `/usaha/${business.id}`
          : `/dashboard/usaha`,
      metadata: {
        business_id: business.id,
        status: decision,
      },
      email: ownerObj.email
        ? {
            to: ownerObj.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
          }
        : undefined,
    });
  }

  revalidatePublicBusinessData(id);
  void safeSyncBusinessRag(id);

  return jsonSuccess(updated);
}
