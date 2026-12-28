import { type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

export const runtime = "nodejs";

const resetRequestSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Isi username Admin terlebih dahulu sebelum menekan Lupa sandi.")
    .max(100)
    .transform((v) => v.toLowerCase()),
});

const RATE_WINDOW_MS = 15 * 60_000;
const RATE_MAX_REQUESTS = 5;
const ipRequests = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipRequests.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipRequests.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipRequests.set(ip, recent);
  return false;
}

function resolveOrigin(request: NextRequest, requestUrl: URL): string {
  if (process.env.NODE_ENV !== "development") {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    if (forwardedHost) {
      const forwardedProto =
        request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
        "https";
      return `${forwardedProto}://${forwardedHost}`;
    }
  }
  return requestUrl.origin;
}

const GENERIC_SUCCESS_MESSAGE =
  "Jika username Admin terdaftar dan aktif, tautan atur ulang kata sandi telah dikirim ke email terdaftar akun Admin.";

/**
 * Mengirim tautan reset password untuk akun Admin berdasarkan username tanpa
 * membocorkan alamat email Admin ke client (anti-enumerasi).
 */
export async function POST(request: NextRequest) {
  if (isRateLimited(getClientIp(request))) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak permintaan reset sandi. Tunggu beberapa menit lalu coba lagi.",
      429
    );
  }

  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) {
    return jsonError(
      "INTERNAL_ERROR",
      "Layanan autentikasi server belum dikonfigurasi.",
      503
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format permintaan tidak valid.", 400);
  }

  const parsed = resetRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Username Admin tidak valid.",
      400
    );
  }

  const identifier = parsed.data.username;
  const adminDb = createSupabaseAdminClient();

  let profileQuery = adminDb
    .from("users")
    .select("email, role, is_active")
    .eq("role", "ADMIN")
    .eq("is_active", true);

  if (identifier.includes("@")) {
    profileQuery = profileQuery.eq("email", identifier);
  } else {
    profileQuery = profileQuery.eq("username", identifier);
  }

  const { data: matched } = await profileQuery.maybeSingle();

  if (matched?.email) {
    const requestUrl = new URL(request.url);
    const origin = resolveOrigin(request, requestUrl);
    const { url, anonKey } = getSupabasePublicEnv();
    const anonClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await anonClient.auth.resetPasswordForEmail(matched.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
  }

  return jsonSuccess({ message: GENERIC_SUCCESS_MESSAGE });
}
