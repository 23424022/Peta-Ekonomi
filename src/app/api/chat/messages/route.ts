import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";
import { buildNewChatEmail } from "@/lib/notifications/email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { sanitizePlainText, sendMessageSchema } from "@/lib/validations/chat";

export const runtime = "nodejs";

const EMAIL_COOLDOWN_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Isi pesan tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const sanitizedContent = sanitizePlainText(parsed.data.content);
  if (!sanitizedContent) {
    return jsonError("VALIDATION_ERROR", "Pesan tidak boleh kosong.", 400, {
      content: ["Pesan tidak boleh kosong."],
    });
  }

  const senderId = auth.context.user.id;
  const hasServiceRole = isSupabaseServiceRoleConfigured();
  const db = hasServiceRole ? createSupabaseAdminClient() : auth.context.supabase;

  const { data: conversation, error: convErr } = await db
    .from("conversations")
    .select(
      `
      id,
      business_id,
      buyer_id,
      last_email_notified_at,
      business:businesses!inner(id, name, owner_id, owner_name),
      buyer:users!conversations_buyer_id_fkey(id, full_name, email)
      `
    )
    .eq("id", parsed.data.conversation_id)
    .maybeSingle();

  if (convErr || !conversation) {
    return jsonError("NOT_FOUND", "Percakapan tidak ditemukan.", 404);
  }

  const biz = Array.isArray(conversation.business)
    ? conversation.business[0]
    : conversation.business;
  const buyer = Array.isArray(conversation.buyer)
    ? conversation.buyer[0]
    : conversation.buyer;

  const isBuyer = conversation.buyer_id === senderId;
  const isOwner = biz?.owner_id === senderId;

  if (!isBuyer && !isOwner) {
    return jsonError(
      "FORBIDDEN",
      "Anda tidak berhak mengirim pesan ke percakapan ini.",
      403
    );
  }

  // Insert melalui client user agar trigger RLS & rate limit (5 pesan/menit sebelum dibalas) berjalan
  const { data: inserted, error: insertErr } = await auth.context.supabase
    .from("messages")
    .insert({
      conversation_id: parsed.data.conversation_id,
      sender_id: senderId,
      content: sanitizedContent,
    })
    .select("id, conversation_id, sender_id, content, is_read, read_at, created_at")
    .single();

  if (insertErr) {
    const msg = insertErr.message ?? "";
    if (
      insertErr.code === "P0001" ||
      msg.toLowerCase().includes("batas pengiriman pesan") ||
      msg.toLowerCase().includes("maksimal 5 pesan")
    ) {
      return jsonError(
        "RATE_LIMITED",
        "Batas pengiriman pesan tercapai (maksimal 5 pesan per menit sebelum dibalas lawan bicara).",
        429
      );
    }

    return jsonError(
      "INTERNAL_ERROR",
      "Gagal mengirim pesan. Silakan coba lagi.",
      500
    );
  }

  // Kirim notifikasi In-App + Web Push (+ Email jika jeda >= 15 menit)
  const recipientId = isBuyer ? biz?.owner_id : conversation.buyer_id;
  if (recipientId && biz) {
    let recipientEmail: string | null = null;
    let recipientName = isBuyer ? biz.owner_name : buyer?.full_name ?? "Pengguna";

    if (isBuyer) {
      const { data: ownerUser } = await db
        .from("users")
        .select("email, full_name")
        .eq("id", recipientId)
        .maybeSingle();
      recipientEmail = ownerUser?.email ?? null;
      if (ownerUser?.full_name) recipientName = ownerUser.full_name;
    } else {
      recipientEmail = buyer?.email ?? null;
    }

    const lastEmailTs = conversation.last_email_notified_at
      ? new Date(conversation.last_email_notified_at).getTime()
      : 0;
    const nowTs = Date.now();
    const shouldSendEmail =
      Boolean(recipientEmail) && nowTs - lastEmailTs >= EMAIL_COOLDOWN_MS;

    if (shouldSendEmail && hasServiceRole) {
      await db
        .from("conversations")
        .update({ last_email_notified_at: new Date(nowTs).toISOString() })
        .eq("id", conversation.id);
    }

    const previewText =
      sanitizedContent.length > 100
        ? `${sanitizedContent.slice(0, 97)}...`
        : sanitizedContent;

    const targetPath = `/dashboard/pesan?conversation=${conversation.id}`;

    await dispatchUserNotification({
      userId: recipientId,
      type: "CHAT_MESSAGE",
      title: `Pesan baru untuk ${biz.name}`,
      body: `${auth.context.profile.full_name}: ${previewText}`,
      linkUrl: targetPath,
      metadata: {
        conversation_id: conversation.id,
        business_id: biz.id,
      },
      email:
        shouldSendEmail && recipientEmail
          ? {
              to: recipientEmail,
              ...buildNewChatEmail({
                recipientName,
                senderName: auth.context.profile.full_name,
                businessName: biz.name,
                messagePreview: previewText,
                targetPath,
              }),
            }
          : undefined,
    });
  }

  return jsonSuccess(inserted, undefined, 201);
}
