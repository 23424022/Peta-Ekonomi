import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { sendTransactionalEmail } from "@/lib/notifications/email";
import { sendWebPushToUser } from "@/lib/notifications/web-push";

export interface DispatchNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string;
  metadata?: Record<string, unknown>;
  email?: {
    to: string;
    subject: string;
    html: string;
  };
}

/**
 * Mengirim notifikasi terpadu ke 3 kanal:
 * 1. In-App (tabel notifications + Supabase Realtime)
 * 2. Web Push (Service Worker VAPID)
 * 3. Transactional Email (Resend, jika konfigurasi email disertakan)
 */
export async function dispatchUserNotification(
  input: DispatchNotificationInput
): Promise<void> {
  if (isSupabaseServiceRoleConfigured()) {
    try {
      const adminClient = createSupabaseAdminClient();
      await adminClient.from("notifications").insert({
        user_id: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link_url: input.linkUrl,
        metadata: input.metadata ?? {},
      });
    } catch {
      // Abaikan gangguan notifikasi agar proses utama bisnis tetap berjalan
    }
  }

  await Promise.allSettled([
    sendWebPushToUser(input.userId, {
      title: input.title,
      body: input.body,
      url: input.linkUrl,
      tag: `${input.type}-${input.userId}`,
    }),
    input.email ? sendTransactionalEmail(input.email) : Promise.resolve(),
  ]);
}

export async function notifyAdminsNewSubmission(params: {
  businessId: string;
  businessName: string;
  ownerName: string;
  isReverification?: boolean;
}): Promise<void> {
  if (!isSupabaseServiceRoleConfigured()) return;

  try {
    const adminClient = createSupabaseAdminClient();
    const { data: admins } = await adminClient
      .from("users")
      .select("id")
      .eq("role", "ADMIN")
      .eq("is_active", true);

    if (!admins || admins.length === 0) return;

    const title = params.isReverification
      ? "Moderasi Ulang Usaha Diperlukan"
      : "Pengajuan Usaha Baru Masuk";
    const body = params.isReverification
      ? `${params.ownerName} mengubah data krusial pada usaha "${params.businessName}".`
      : `${params.ownerName} mendaftarkan usaha baru "${params.businessName}" untuk diverifikasi.`;

    await Promise.allSettled(
      admins.map((admin) =>
        dispatchUserNotification({
          userId: admin.id,
          type: params.isReverification
            ? "BUSINESS_REVERIFICATION"
            : "BUSINESS_NEW_SUBMISSION",
          title,
          body,
          linkUrl: `/admin/verifikasi?business=${params.businessId}`,
          metadata: { business_id: params.businessId },
        })
      )
    );
  } catch {
    // Abaikan gangguan notifikasi agar pengajuan usaha tetap tersimpan
  }
}
