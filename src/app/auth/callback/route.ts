import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));
  const isAdminPortalRequest = nextPath.startsWith("/admin");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=konfigurasi", requestUrl.origin));
  }

  if (!code) {
    return NextResponse.redirect(
      new URL(
        isAdminPortalRequest
          ? "/admin/login?error=oauth_gagal"
          : "/login?error=kode_oauth_kosong",
        requestUrl.origin
      )
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL(
        isAdminPortalRequest ? "/admin/login?error=oauth_gagal" : "/login?error=oauth_gagal",
        requestUrl.origin
      )
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      new URL(isAdminPortalRequest ? "/admin/login" : "/login", requestUrl.origin)
    );
  }

  const adminClient = createSupabaseAdminClient();
  const { data: profile } = await adminClient
    .from("users")
    .select("role, whatsapp_number, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_active === false) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      new URL(
        isAdminPortalRequest
          ? "/admin/login?error=akun_nonaktif"
          : "/login?error=akun_nonaktif",
        requestUrl.origin
      )
    );
  }

  const isAdminUser = profile?.role === "ADMIN";
  const isPasswordReset = nextPath === "/reset-password";

  if (isPasswordReset) {
    return NextResponse.redirect(new URL("/reset-password", requestUrl.origin));
  }

  // Pemisahan login ketat saat Google OAuth callback
  if (isAdminPortalRequest && !isAdminUser) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      new URL("/admin/login?error=bukan_admin", requestUrl.origin)
    );
  }

  if (!isAdminPortalRequest && isAdminUser) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      new URL("/login?error=gunakan_portal_admin", requestUrl.origin)
    );
  }

  if (
    !isAdminUser &&
    (!profile?.whatsapp_number || profile.whatsapp_number.trim() === "") &&
    nextPath.startsWith("/dashboard/usaha/baru")
  ) {
    const onboardingUrl = new URL("/onboarding/whatsapp", requestUrl.origin);
    onboardingUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(onboardingUrl);
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
