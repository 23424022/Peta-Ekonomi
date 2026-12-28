import { timingSafeEqual } from "node:crypto";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import {
  SitasnudaSchemaError,
  resolveSystemSyncActorId,
  syncSitasnudaBusinesses,
} from "@/lib/sync/sitasnuda";

export const runtime = "nodejs";
export const maxDuration = 60;

function verifySecretToken(
  provided: string | null,
  expected: string
): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Endpoint terjadwal untuk Vercel Cron (lihat vercel.json).
 * Dilindungi oleh `CRON_SECRET` via header `Authorization: Bearer <secret>`.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim() ?? "";
  if (!cronSecret) {
    return jsonError(
      "INTERNAL_ERROR",
      "CRON_SECRET belum dikonfigurasi pada environment server.",
      503
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!verifySecretToken(bearerToken, cronSecret)) {
    return jsonError("UNAUTHORIZED", "Token cron tidak valid.", 401);
  }

  if (!isSupabaseServiceRoleConfigured()) {
    return jsonError(
      "INTERNAL_ERROR",
      "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi untuk cron sync.",
      503
    );
  }

  try {
    const db = createSupabaseAdminClient();
    const actorId = await resolveSystemSyncActorId(db);
    const result = await syncSitasnudaBusinesses({ db, actorId });
    return jsonSuccess(result);
  } catch (err) {
    if (err instanceof SitasnudaSchemaError) {
      return jsonError("INTERNAL_ERROR", err.message, 409);
    }
    return jsonError(
      "INTERNAL_ERROR",
      err instanceof Error
        ? err.message
        : "Terjadi gangguan saat menjalankan cron sync SITASNUDA.",
      502
    );
  }
}
