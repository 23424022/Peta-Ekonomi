import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { pushSubscriptionSchema } from "@/lib/validations/chat";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = pushSubscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data langganan push tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const { supabase, user } = auth.context;
  const userAgent = request.headers.get("user-agent") ?? null;

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      user_agent: userAgent,
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal menyimpan langganan notifikasi perangkat.",
      500
    );
  }

  return jsonSuccess({ subscribed: true }, undefined, 201);
}

const deleteSchema = z.object({
  endpoint: z.string().trim().url("Endpoint langganan push tidak valid."),
});

export async function DELETE(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Endpoint tidak valid.",
      400
    );
  }

  const { supabase, user } = auth.context;
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", parsed.data.endpoint);

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal menghapus langganan notifikasi perangkat.",
      500
    );
  }

  return jsonSuccess({ unsubscribed: true });
}
