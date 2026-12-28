import { timingSafeEqual } from "node:crypto";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import {
  SitasnudaSchemaError,
  resolveSystemSyncActorId,
  syncSitasnudaWebhookPayload,
  type SitasnudaRawRecord,
} from "@/lib/sync/sitasnuda";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_WEBHOOK_RECORDS = 100;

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

function extractRecords(payload: unknown): SitasnudaRawRecord[] {
  if (Array.isArray(payload)) {
    return payload.filter(
      (item): item is SitasnudaRawRecord => Boolean(item && typeof item === "object")
    );
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const obj = payload as Record<string, unknown>;

  for (const key of ["data", "items", "records"]) {
    const val = obj[key];
    if (Array.isArray(val)) {
      return val.filter(
        (item): item is SitasnudaRawRecord => Boolean(item && typeof item === "object")
      );
    }
    if (val && typeof val === "object") {
      return [val as SitasnudaRawRecord];
    }
  }

  if (obj.record && typeof obj.record === "object") {
    return [obj.record as SitasnudaRawRecord];
  }

  if ("external_id" in obj || "id" in obj || "nama_usaha" in obj || "name" in obj) {
    return [obj as SitasnudaRawRecord];
  }

  return [];
}

/**
 * Endpoint penerima webhook real-time dari SITASNUDA (nusidoarjo.org).
 * Dilindungi oleh `SITASNUDA_WEBHOOK_SECRET` via header `x-webhook-secret`
 * atau `Authorization: Bearer <secret>`.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.SITASNUDA_WEBHOOK_SECRET?.trim() ?? "";
  if (!webhookSecret) {
    return jsonError(
      "INTERNAL_ERROR",
      "Webhook SITASNUDA belum diaktifkan (SITASNUDA_WEBHOOK_SECRET belum diatur).",
      503
    );
  }

  const headerSecret = request.headers.get("x-webhook-secret")?.trim() ?? null;
  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  const isValid =
    verifySecretToken(headerSecret, webhookSecret) ||
    verifySecretToken(bearerToken, webhookSecret);

  if (!isValid) {
    return jsonError("UNAUTHORIZED", "Secret webhook tidak valid.", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(
      "VALIDATION_ERROR",
      "Body webhook harus berupa JSON yang valid.",
      400
    );
  }

  const records = extractRecords(body);
  if (records.length === 0) {
    return jsonError(
      "VALIDATION_ERROR",
      "Payload webhook tidak berisi data badan usaha yang dikenali.",
      400
    );
  }

  if (records.length > MAX_WEBHOOK_RECORDS) {
    return jsonError(
      "VALIDATION_ERROR",
      `Maksimal ${MAX_WEBHOOK_RECORDS} data per pengiriman webhook.`,
      400
    );
  }

  if (!isSupabaseServiceRoleConfigured()) {
    return jsonError(
      "INTERNAL_ERROR",
      "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi untuk webhook sync.",
      503
    );
  }

  try {
    const db = createSupabaseAdminClient();
    const actorId = await resolveSystemSyncActorId(db);
    const result = await syncSitasnudaWebhookPayload({ db, actorId, records });
    return jsonSuccess(result);
  } catch (err) {
    if (err instanceof SitasnudaSchemaError) {
      return jsonError("INTERNAL_ERROR", err.message, 409);
    }
    return jsonError(
      "INTERNAL_ERROR",
      err instanceof Error
        ? err.message
        : "Terjadi gangguan saat memproses webhook SITASNUDA.",
      502
    );
  }
}
