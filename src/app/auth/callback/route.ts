import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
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

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

interface CallbackProfile {
  role?: string;
  whatsapp_number?: string | null;
  is_active?: boolean;
}

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const rawType = requestUrl.searchParams.get("type");
  const otpType =
    rawType && VALID_OTP_TYPES.has(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  const nextCookieRaw = request.cookies.get("nu_auth_next")?.value;
  let decodedNextCookie: string | null = null;
  if (nextCookieRaw) {
    try {
      decodedNextCookie = decodeURIComponent(nextCookieRaw);
    } catch {
      decodedNextCookie = nextCookieRaw;
    }
  }

  const nextPath = sanitizeNextPath(
    requestUrl.searchParams.get("next") ?? decodedNextCookie
  );
  const isAdminPortalRequest =
    nextPath.startsWith("/admin") && !nextPath.startsWith("/admin/login");
  const loginBase = isAdminPortalRequest ? "/admin/login" : "/login";

  const isHttps = origin.startsWith("https://");

  const redirectWithCookies = (
    targetPathOrUrl: string | URL,
    cookiesToApply: PendingCookie[]
  ) => {
    const response = NextResponse.redirect(
      targetPathOrUrl instanceof URL
        ? targetPathOrUrl
        : new URL(targetPathOrUrl, origin)
    );
    response.headers.set("Cache-Control", "no-store");
    const deduped = new Map<string, PendingCookie>();
    for (const item of cookiesToApply) {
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
    response.cookies.set("nu_auth_next", "", {
      maxAge: 0,
      path: "/",
      sameSite: "lax",
      secure: isHttps,
    });
    return response;
  };

  if (!isSupabaseConfigured()) {
    return redirectWithCookies(`${loginBase}?error=konfigurasi`, []);
  }

  const providerError = requestUrl.searchParams.get("error");
  if (providerError) {
    const rawDetail =
      requestUrl.searchParams.get("error_description") ??
      requestUrl.searchParams.get("error_code") ??
      providerError;
    const sanitizedDetail = rawDetail.trim().slice(0, 180);
    const errUrl = new URL(loginBase, origin);
    errUrl.searchParams.set("error", "oauth_gagal");
    if (sanitizedDetail) {
      errUrl.searchParams.set("detail", sanitizedDetail);
    }
    return redirectWithCookies(errUrl, []);
  }

  if (!code && !(tokenHash && otpType)) {
    return redirectWithCookies(`${loginBase}?error=kode_oauth_kosong`, []);
  }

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

  const authExchangeError = code
    ? (await supabase.auth.exchangeCodeForSession(code)).error
    : (
        await supabase.auth.verifyOtp({
          token_hash: tokenHash!,
          type: otpType!,
        })
      ).error;

  if (authExchangeError) {
    const errUrl = new URL(loginBase, origin);
    errUrl.searchParams.set("error", "oauth_gagal");
    const sanitizedDetail = authExchangeError.message?.trim().slice(0, 180);
    if (sanitizedDetail) {
      errUrl.searchParams.set("detail", sanitizedDetail);
    }
    return redirectWithCookies(errUrl, pendingCookies);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirectWithCookies(`${loginBase}?error=oauth_gagal`, pendingCookies);
  }

  const hasServiceRole = isSupabaseServiceRoleConfigured();
  let profile: CallbackProfile | null = null;

  try {
    if (hasServiceRole) {
      const adminClient = createSupabaseAdminClient();
      const { data, error: adminSelectErr } = await adminClient
        .from("users")
        .select("role, whatsapp_number, is_active")
        .eq("id", user.id)
        .maybeSingle<CallbackProfile>();

      if (adminSelectErr) {
        const { data: fallbackData } = await supabase
          .from("users")
          .select("role, whatsapp_number, is_active")
          .eq("id", user.id)
          .maybeSingle<CallbackProfile>();
        profile = fallbackData;
      } else {
        profile = data;

        if (!profile) {
          const email = user.email ?? `${user.id}@pengguna.local`;
          const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
          const candidateName =
            (typeof meta.full_name === "string" && meta.full_name.trim()) ||
            (typeof meta.name === "string" && meta.name.trim()) ||
            email.split("@")[0] ||
            "Warga NU";
          const safeFullName =
            candidateName.trim().length >= 2 ? candidateName.trim() : "Warga NU";
          const avatarUrl =
            typeof meta.avatar_url === "string" && meta.avatar_url.trim()
              ? meta.avatar_url.trim()
              : typeof meta.picture === "string" && meta.picture.trim()
              ? meta.picture.trim()
              : null;

          const { data: upsertedProfile } = await adminClient
            .from("users")
            .upsert(
              {
                id: user.id,
                email,
                full_name: safeFullName,
                whatsapp_number: null,
                role: "USER",
                avatar_url: avatarUrl,
                is_active: true,
              },
              { onConflict: "id" }
            )
            .select("role, whatsapp_number, is_active")
            .maybeSingle<CallbackProfile>();
          profile = upsertedProfile;
        }
      }
    } else {
      const { data } = await supabase
        .from("users")
        .select("role, whatsapp_number, is_active")
        .eq("id", user.id)
        .maybeSingle<CallbackProfile>();
      profile = data;
    }
  } catch {
    const { data } = await supabase
      .from("users")
      .select("role, whatsapp_number, is_active")
      .eq("id", user.id)
      .maybeSingle<CallbackProfile>();
    profile = data;
  }

  if (profile?.is_active === false) {
    await supabase.auth.signOut();
    return redirectWithCookies(`${loginBase}?error=akun_nonaktif`, pendingCookies);
  }

  const isAdminUser = profile?.role === "ADMIN";
  const isPasswordReset = nextPath === "/reset-password";

  if (isPasswordReset) {
    return redirectWithCookies("/reset-password", pendingCookies);
  }

  // Pemisahan login ketat saat Google OAuth callback
  if (isAdminPortalRequest && !isAdminUser) {
    await supabase.auth.signOut();
    return redirectWithCookies("/admin/login?error=bukan_admin", pendingCookies);
  }

  if (!isAdminPortalRequest && isAdminUser) {
    await supabase.auth.signOut();
    return redirectWithCookies("/login?error=gunakan_portal_admin", pendingCookies);
  }

  if (
    !isAdminUser &&
    (!profile?.whatsapp_number || profile.whatsapp_number.trim() === "") &&
    nextPath.startsWith("/dashboard/usaha/baru")
  ) {
    const onboardingUrl = new URL("/onboarding/whatsapp", origin);
    onboardingUrl.searchParams.set("next", nextPath);
    return redirectWithCookies(onboardingUrl, pendingCookies);
  }

  return redirectWithCookies(nextPath, pendingCookies);
}
