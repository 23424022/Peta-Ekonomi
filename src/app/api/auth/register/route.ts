import { type NextRequest } from "next/server";
import { parseSupabaseAuthError } from "@/lib/auth/auth-error-messages";
import { formatZodErrors, jsonError, jsonSuccess } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { registerSchema } from "@/lib/validations/auth";

export const runtime = "nodejs";

const REGISTER_WINDOW_MS = 10 * 60 * 1000;
const REGISTER_MAX_ATTEMPTS = 10;
const registerHits = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const prev = registerHits.get(ipKey) ?? [];
  const fresh = prev.filter((ts) => now - ts < REGISTER_WINDOW_MS);
  if (fresh.length >= REGISTER_MAX_ATTEMPTS) {
    registerHits.set(ipKey, fresh);
    return true;
  }
  fresh.push(now);
  registerHits.set(ipKey, fresh);
  if (registerHits.size > 500) {
    const oldestKey = registerHits.keys().next().value;
    if (oldestKey) registerHits.delete(oldestKey);
  }
  return false;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return forwarded || realIp || "unknown";
}

function isDuplicateUserError(message: string, code?: string): boolean {
  const lower = message.toLowerCase();
  const c = (code ?? "").toLowerCase();
  return (
    c === "email_exists" ||
    c === "user_already_exists" ||
    lower.includes("already been registered") ||
    lower.includes("already registered") ||
    lower.includes("already exists")
  );
}

/**
 * Pendaftaran akun pemilik usaha / warga NU di sisi server agar tidak
 * terhambat limit/timeout SMTP OTP bawaan Supabase, lalu langsung bisa masuk.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) {
    return jsonError(
      "INTERNAL_ERROR",
      "Pendaftaran instan server belum tersedia.",
      503
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak percobaan pendaftaran dari jaringan ini. Silakan tunggu beberapa menit lalu coba lagi.",
      429
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format data pendaftaran tidak valid.", 400);
  }

  const parsed = registerSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstMsg =
      parsed.error.issues[0]?.message ?? "Periksa kembali isian formulir.";
    return jsonError(
      "VALIDATION_ERROR",
      firstMsg,
      400,
      formatZodErrors(parsed.error)
    );
  }

  try {
    const admin = createSupabaseAdminClient();

    const { data: existingProfile } = await admin
      .from("users")
      .select("id")
      .ilike("email", parsed.data.email)
      .limit(1)
      .maybeSingle();

    if (existingProfile?.id) {
      return jsonError(
        "VALIDATION_ERROR",
        "Email ini sudah terdaftar. Silakan masuk dengan akun yang sudah ada atau gunakan email lain.",
        409
      );
    }

    const normalizedWa = parsed.data.whatsapp_number
      ? parsed.data.whatsapp_number.trim() || null
      : null;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.full_name,
        whatsapp_number: normalizedWa,
      },
    });

    if (createErr || !created.user) {
      const errMsg = createErr?.message ?? "";
      const errCode =
        createErr && "code" in createErr ? String(createErr.code ?? "") : "";
      if (isDuplicateUserError(errMsg, errCode)) {
        return jsonError(
          "VALIDATION_ERROR",
          "Email ini sudah terdaftar. Silakan masuk dengan akun yang sudah ada atau gunakan email lain.",
          409
        );
      }

      console.error("[auth/register] createUser failed:", createErr);
      return jsonError(
        "INTERNAL_ERROR",
        parseSupabaseAuthError(createErr, "register").message,
        500
      );
    }

    // Sinkronisasi defensif jika trigger auth belum menyalin nama/WA ke public.users
    try {
      await admin
        .from("users")
        .update({
          full_name: parsed.data.full_name,
          ...(normalizedWa ? { whatsapp_number: normalizedWa } : {}),
        })
        .eq("id", created.user.id);
    } catch {
      // Abaikan karena trigger handle_new_auth_user sudah mengisi public.users
    }

    return jsonSuccess(
      {
        mode: "instant_login" as const,
        email: parsed.data.email,
      },
      undefined,
      201
    );
  } catch (err) {
    console.error("[auth/register] unexpected error:", err);
    return jsonError(
      "INTERNAL_ERROR",
      "Terjadi gangguan sementara saat membuat akun. Silakan coba lagi.",
      500
    );
  }
}
