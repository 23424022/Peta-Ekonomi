import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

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

/** Masuk sekali klik dari tautan WhatsApp (magic link berbasis token_hash). */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);
  const tokenHash = requestUrl.searchParams.get("token_hash");

  const redirectWithCookies = (
    targetPath: string,
    cookiesToApply: PendingCookie[]
  ) => {
    const response = NextResponse.redirect(new URL(targetPath, origin));
    for (const { name, value, options } of cookiesToApply) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  if (!isSupabaseConfigured()) {
    return redirectWithCookies("/login?error=konfigurasi", []);
  }

  if (!tokenHash) {
    return redirectWithCookies("/login?error=tautan_tidak_valid", []);
  }

  const pendingCookies: PendingCookie[] = [];
  const { url, anonKey } = getSupabasePublicEnv();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: PendingCookie[]) {
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  const { error } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });

  if (error) {
    return redirectWithCookies("/login?error=tautan_kadaluarsa", pendingCookies);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirectWithCookies("/login?error=tautan_kadaluarsa", pendingCookies);
  }

  let profile: { role?: string; is_active?: boolean } | null = null;
  try {
    if (isSupabaseServiceRoleConfigured()) {
      const adminClient = createSupabaseAdminClient();
      const { data } = await adminClient
        .from("users")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle<{ role?: string; is_active?: boolean }>();
      profile = data;
    } else {
      const { data } = await supabase
        .from("users")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle<{ role?: string; is_active?: boolean }>();
      profile = data;
    }
  } catch {
    const { data } = await supabase
      .from("users")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle<{ role?: string; is_active?: boolean }>();
    profile = data;
  }

  if (profile?.is_active === false) {
    await supabase.auth.signOut();
    return redirectWithCookies("/login?error=akun_nonaktif", pendingCookies);
  }

  if (profile?.role === "ADMIN") {
    await supabase.auth.signOut();
    return redirectWithCookies("/login?error=gunakan_portal_admin", pendingCookies);
  }

  return redirectWithCookies("/dashboard", pendingCookies);
}
