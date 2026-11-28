import { z } from "zod";
import { jsonError, jsonSuccess, requireAuth } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Percakapan tidak ditemukan.", 404);
  }

  const userId = auth.context.user.id;
  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const { data: conversation, error: convErr } = await db
    .from("conversations")
    .select(
      `
      id,
      business_id,
      buyer_id,
      last_message_at,
      business:businesses!inner(id, name, owner_id, owner_name),
      buyer:users!conversations_buyer_id_fkey(id, full_name, avatar_url)
      `
    )
    .eq("id", id)
    .maybeSingle();

  if (convErr || !conversation) {
    return jsonError("NOT_FOUND", "Percakapan tidak ditemukan.", 404);
  }

  const biz = Array.isArray(conversation.business)
    ? conversation.business[0]
    : conversation.business;
  const isParticipant =
    conversation.buyer_id === userId || biz?.owner_id === userId;

  if (!isParticipant) {
    return jsonError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke percakapan ini.",
      403
    );
  }

  // Tandai pesan lawan bicara & notifikasi chat terkait sebagai sudah dibaca
  const nowIso = new Date().toISOString();
  await db
    .from("messages")
    .update({ is_read: true, read_at: nowIso })
    .eq("conversation_id", id)
    .neq("sender_id", userId)
    .eq("is_read", false);

  try {
    await db
      .from("notifications")
      .update({ is_read: true, read_at: nowIso })
      .eq("user_id", userId)
      .eq("type", "CHAT_MESSAGE")
      .eq("is_read", false)
      .contains("metadata", { conversation_id: id });
  } catch {
    // Abaikan jika metadata query tidak didukung atau gagal ringan
  }

  const { data: messages, error: msgErr } = await db
    .from("messages")
    .select("id, conversation_id, sender_id, content, is_read, read_at, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(200);

  if (msgErr) {
    return jsonError("INTERNAL_ERROR", "Gagal memuat riwayat pesan.", 500);
  }

  return jsonSuccess({
    conversation,
    messages: messages ?? [],
  });
}
