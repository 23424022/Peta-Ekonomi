import webpush from "web-push";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

function isVapidConfigured(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  return Boolean(
    publicKey &&
      privateKey &&
      !publicKey.includes("isi-vapid") &&
      !privateKey.includes("isi-vapid")
  );
}

export interface WebPushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

export async function sendWebPushToUser(
  userId: string,
  payload: WebPushPayload
): Promise<{ sentCount: number; skipped?: boolean }> {
  if (!isVapidConfigured() || !isSupabaseServiceRoleConfigured()) {
    return { sentCount: 0, skipped: true };
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY!.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:admin@pcnusidoarjo.or.id";

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const adminClient = createSupabaseAdminClient();
  const { data: subscriptions, error } = await adminClient
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", userId);

  if (error || !subscriptions || subscriptions.length === 0) {
    return { sentCount: 0 };
  }

  let sentCount = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload)
        );
        sentCount += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await adminClient
      .from("push_subscriptions")
      .delete()
      .in("id", expiredIds);
  }

  return { sentCount };
}
