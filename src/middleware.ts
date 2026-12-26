import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

function isSafeRedirectPath(path: string | null): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//"));
}

export async function middleware(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  if (pathname === "/") {
    const hasOAuthCode = request.nextUrl.searchParams.has("code");
    const hasOtpTokenHash =
      request.nextUrl.searchParams.has("token_hash") &&
      request.nextUrl.searchParams.has("type");
    const hasOAuthError =
      request.nextUrl.searchParams.has("error") &&
      (request.nextUrl.searchParams.has("error_description") ||
        request.nextUrl.searchParams.has("error_code"));
    if (hasOAuthCode || hasOtpTokenHash || hasOAuthError) {
      const callbackUrl = new URL("/auth/callback", request.url);
      request.nextUrl.searchParams.forEach((value, key) => {
        callbackUrl.searchParams.set(key, value);
      });
      return NextResponse.redirect(callbackUrl);
    }
    return NextResponse.next();
  }

  const isOwnerArea = pathname.startsWith("/dashboard");
  const isAdminLoginPage = pathname === "/admin/login";
  const isAdminArea = pathname.startsWith("/admin") && !isAdminLoginPage;
  const isOnboardingArea = pathname.startsWith("/onboarding");
  const isAuthPage = pathname === "/login" || pathname === "/register";

  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (!hasAuthCookie) {
    if (isOwnerArea || isOnboardingArea) {
      const loginUrl = new URL("/login", request.url);
      const nextPath = `${pathname}${request.nextUrl.search}`;
      if (isSafeRedirectPath(nextPath)) {
        loginUrl.searchParams.set("next", nextPath);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (isAdminArea) {
      const adminLoginUrl = new URL("/admin/login", request.url);
      const nextPath = `${pathname}${request.nextUrl.search}`;
      if (isSafeRedirectPath(nextPath)) {
        adminLoginUrl.searchParams.set("next", nextPath);
      }
      return NextResponse.redirect(adminLoginUrl);
    }

    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if ((isOwnerArea || isOnboardingArea) && !user) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${pathname}${request.nextUrl.search}`;
    if (isSafeRedirectPath(nextPath)) {
      loginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminArea && !user) {
    const adminLoginUrl = new URL("/admin/login", request.url);
    const nextPath = `${pathname}${request.nextUrl.search}`;
    if (isSafeRedirectPath(nextPath)) {
      adminLoginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(adminLoginUrl);
  }

  if (
    user &&
    (isOwnerArea || isAdminArea || isAdminLoginPage || isAuthPage || isOnboardingArea)
  ) {
    const serviceKey = isSupabaseServiceRoleConfigured()
      ? process.env.SUPABASE_SERVICE_ROLE_KEY!.trim()
      : null;

    let profile: {
      role?: string;
      whatsapp_number?: string | null;
      is_active?: boolean;
    } | null = null;

    if (serviceKey) {
      try {
        const serviceClient = createClient(url, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error: serviceErr } = await serviceClient
          .from("users")
          .select("role, whatsapp_number, is_active")
          .eq("id", user.id)
          .maybeSingle();
        if (!serviceErr && data) {
          profile = data;
        }
      } catch {
        // fallback ke klien server terautentikasi di bawah
      }
    }

    if (!profile) {
      const { data: userProfile } = await supabase
        .from("users")
        .select("role, whatsapp_number, is_active")
        .eq("id", user.id)
        .maybeSingle();
      profile = userProfile;
    }

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      const targetLogin = isAdminArea || isAdminLoginPage ? "/admin/login" : "/login";
      return NextResponse.redirect(
        new URL(`${targetLogin}?error=akun_nonaktif`, request.url)
      );
    }

    const isAdminUser = profile?.role === "ADMIN";

    // Pemisahan ketat: Admin PCNU hanya berada di /admin/**, Pemilik Usaha hanya di /dashboard/**
    // Admin yang sudah login diarahkan ke /admin bila membuka /admin/login; gunakan keluar akun untuk berganti akun.
    // Pengecualian UX: bila Admin mengklik tombol chat pemilik usaha (/dashboard/pesan?business=...), arahkan ke /login dengan info ganti akun pribadi.
    if (isAdminUser) {
      if (
        pathname === "/dashboard/pesan" &&
        request.nextUrl.searchParams.has("business")
      ) {
        const nextPath = `${pathname}${request.nextUrl.search}`;
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("info", "chat_akun_pribadi");
        if (isSafeRedirectPath(nextPath)) {
          loginUrl.searchParams.set("next", nextPath);
        }
        return NextResponse.redirect(loginUrl);
      }

      if (isOwnerArea || isOnboardingArea || pathname === "/register" || isAdminLoginPage) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    } else {
      if (isAdminArea) {
        return NextResponse.redirect(
          new URL("/admin/login?error=bukan_admin", request.url)
        );
      }

      if (
        pathname.startsWith("/dashboard/usaha/baru") &&
        (!profile?.whatsapp_number || profile.whatsapp_number.trim() === "")
      ) {
        const onboardingUrl = new URL("/onboarding/whatsapp", request.url);
        onboardingUrl.searchParams.set("next", "/dashboard/usaha/baru");
        return NextResponse.redirect(onboardingUrl);
      }

      if (isAuthPage) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/admin",
    "/admin/:path*",
    "/onboarding/:path*",
    "/login",
    "/register",
  ],
};
