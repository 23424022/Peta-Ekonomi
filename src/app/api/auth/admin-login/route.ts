import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { jsonError } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { adminLoginSchema } from "@/lib/validations/auth";

export const runtime = "nodejs";

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

const RATE_WINDOW_MS = 5 * 60_000;
const RATE_MAX_ATTEMPTS = 10;
const ipAttempts = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipAttempts.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_ATTEMPTS) {
    ipAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipAttempts.set(ip, recent);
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

function attachCookies(
  response: NextResponse,
  cookies: PendingCookie[],
  isHttps: boolean
) {
  response.headers.set("Cache-Control", "no-store");
  const deduped = new Map<string, PendingCookie>();
  for (const item of cookies) {
    deduped.set(item.name, item);
  }
  for (const { name, value, options } of deduped.values()) {
    response.cookies.set(name, value, {
      ...options,
      path: "/",
      sameSite: "lax",
      secure: isHttps,
    });
  }
  return response;
}

/**
 * Login server-side untuk Admin PCNU/LPNU memakai username (atau email sebagai cadangan).
 * Email akun admin tidak pernah diekspos kembali ke browser.
 */
export async function POST(request: NextRequest) {
  if (isRateLimited(getClientIp(request))) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.",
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

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data masuk tidak valid.",
      400
    );
  }

  const identifier = parsed.data.username;
  const adminDb = createSupabaseAdminClient();

  let profileQuery = adminDb
    .from("users")
    .select("id, email, full_name, username, role, is_active");

  if (identifier.includes("@")) {
    profileQuery = profileQuery.eq("email", identifier);
  } else {
    profileQuery = profileQuery.eq("username", identifier);
  }

  const { data: matchedUser, error: lookupErr } =
    await profileQuery.maybeSingle();

  if (lookupErr) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memeriksa akun Admin. Pastikan migrasi 009_admin_username.sql sudah dijalankan.",
      500
    );
  }

  if (!matchedUser?.email) {
    return jsonError(
      "UNAUTHORIZED",
      "Username atau kata sandi Admin tidak valid.",
      401
    );
  }

  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);
  const isHttps = origin.startsWith("https://");
  const pendingCookies: PendingCookie[] = [];
  const { url, anonKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure: isHttps,
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: PendingCookie[]) {
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  const { data: authData, error: signInErr } =
    await supabase.auth.signInWithPassword({
      email: matchedUser.email,
      password: parsed.data.password,
    });

  if (signInErr || !authData.user) {
    return attachCookies(
      jsonError(
        "UNAUTHORIZED",
        "Username atau kata sandi Admin tidak valid.",
        401
      ),
      pendingCookies,
      isHttps
    );
  }

  if (matchedUser.is_active === false) {
    await supabase.auth.signOut();
    return attachCookies(
      jsonError("FORBIDDEN", "Akun Admin Anda sedang dinonaktifkan.", 403),
      pendingCookies,
      isHttps
    );
  }

  if (matchedUser.role !== "ADMIN") {
    await supabase.auth.signOut();
    return attachCookies(
      jsonError("FORBIDDEN", "Akun ini bukan akun Admin PCNU.", 403),
      pendingCookies,
      isHttps
    );
  }

  const okResponse = NextResponse.json({
    success: true,
    data: {
      username: matchedUser.username ?? null,
      full_name: matchedUser.full_name,
      role: "ADMIN",
    },
  });

  return attachCookies(okResponse, pendingCookies, isHttps);
}
