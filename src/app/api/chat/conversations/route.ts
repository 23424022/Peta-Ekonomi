import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { createConversationSchema } from "@/lib/validations/chat";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const userId = auth.context.user.id;
  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;

  const { data: ownedBusinesses } = await db
    .from("businesses")
    .select("id")
    .eq("owner_id", userId);

  const ownedIds = (ownedBusinesses ?? []).map((b) => b.id);

  let convQuery = db
    .from("conversations")
    .select(
      `
      id,
      business_id,
      buyer_id,
      last_message_at,
      last_email_notified_at,
      created_at,
      updated_at,
      business:businesses!inner(id, name, owner_id, owner_name, status, photos:business_photos(public_url, sort_order)),
      buyer:users!conversations_buyer_id_fkey(id, full_name, avatar_url)
      `
    )
    .order("last_message_at", { ascending: false });

  if (ownedIds.length > 0) {
    convQuery = convQuery.or(
      `buyer_id.eq.${userId},business_id.in.(${ownedIds.join(",")})`
    );
  } else {
    convQuery = convQuery.eq("buyer_id", userId);
  }

  const { data: conversations, error } = await convQuery;

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memuat daftar percakapan.",
      500
    );
  }

  const convIds = (conversations ?? []).map((c) => c.id);
  const unreadMap = new Map<string, number>();
  const lastMsgMap = new Map<
    string,
    { content: string; created_at: string; sender_id: string }
  >();

  if (convIds.length > 0) {
    const [{ data: unreadRows }, { data: recentMessages }] = await Promise.all([
      db
        .from("messages")
        .select("conversation_id")
        .in("conversation_id", convIds)
        .neq("sender_id", userId)
        .eq("is_read", false),
      db
        .from("messages")
        .select("conversation_id, content, created_at, sender_id")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: false })
        .limit(Math.max(convIds.length * 4, 50)),
    ]);

    for (const u of unreadRows ?? []) {
      unreadMap.set(
        u.conversation_id,
        (unreadMap.get(u.conversation_id) ?? 0) + 1
      );
    }
    for (const m of recentMessages ?? []) {
      if (!lastMsgMap.has(m.conversation_id)) {
        lastMsgMap.set(m.conversation_id, {
          content: m.content,
          created_at: m.created_at,
          sender_id: m.sender_id,
        });
      }
    }
  }

  const items = (conversations ?? []).map((conv) => {
    const biz = Array.isArray(conv.business) ? conv.business[0] : conv.business;
    const buyer = Array.isArray(conv.buyer) ? conv.buyer[0] : conv.buyer;
    const photos = Array.isArray(biz?.photos)
      ? [...biz.photos].sort((a, b) => a.sort_order - b.sort_order)
      : [];
    const isCurrentUserBuyer = conv.buyer_id === userId;

    return {
      id: conv.id,
      business_id: conv.business_id,
      buyer_id: conv.buyer_id,
      last_message_at: conv.last_message_at,
      role_in_chat: isCurrentUserBuyer ? ("PEMBELI" as const) : ("PEMILIK" as const),
      counterpart_name: isCurrentUserBuyer
        ? biz?.owner_name ?? "Pemilik Usaha"
        : buyer?.full_name ?? "Pengguna",
      business: biz
        ? {
            id: biz.id,
            name: biz.name,
            owner_id: biz.owner_id,
            owner_name: biz.owner_name,
            status: biz.status,
            primary_photo_url: photos[0]?.public_url ?? null,
          }
        : null,
      last_message: lastMsgMap.get(conv.id) ?? null,
      unread_count: unreadMap.get(conv.id) ?? 0,
    };
  });

  const totalUnread = items.reduce((acc, item) => acc + item.unread_count, 0);

  return jsonSuccess({ items, total_unread: totalUnread });
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  if (
    typeof body === "object" &&
    body !== null &&
    "business_id" in body &&
    typeof (body as { business_id?: unknown }).business_id === "string"
  ) {
    const candidateId = (body as { business_id: string }).business_id.trim();
    if (
      candidateId.length > 0 &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        candidateId
      )
    ) {
      return jsonError(
        "VALIDATION_ERROR",
        "Usaha ini merupakan profil direktori awal yang belum memiliki akun pengelola aktif untuk chat internal. Silakan hubungi langsung melalui tombol WhatsApp di halaman detail usaha.",
        400
      );
    }
  }

  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      "Permintaan percakapan tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const db = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const { data: business, error: bizErr } = await db
    .from("businesses")
    .select("id, owner_id, name, status")
    .eq("id", parsed.data.business_id)
    .maybeSingle();

  if (bizErr || !business) {
    return jsonError("NOT_FOUND", "Usaha tidak ditemukan.", 404);
  }

  if (business.status !== "APPROVED") {
    return jsonError(
      "FORBIDDEN",
      "Pesan hanya dapat dikirimkan ke usaha yang sudah terverifikasi.",
      403
    );
  }

  if (business.owner_id === auth.context.user.id) {
    return jsonError(
      "FORBIDDEN",
      "Anda tidak dapat memulai percakapan dengan usaha milik sendiri.",
      403
    );
  }

  const { data: existing } = await db
    .from("conversations")
    .select("id, business_id, buyer_id, last_message_at")
    .eq("business_id", business.id)
    .eq("buyer_id", auth.context.user.id)
    .maybeSingle();

  if (existing) {
    return jsonSuccess(existing);
  }

  const { data: created, error: createErr } = await auth.context.supabase
    .from("conversations")
    .insert({
      business_id: business.id,
      buyer_id: auth.context.user.id,
    })
    .select("id, business_id, buyer_id, last_message_at")
    .single();

  if (createErr || !created) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal membuat ruang percakapan baru.",
      500
    );
  }

  return jsonSuccess(created, undefined, 201);
}
