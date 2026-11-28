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

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Halaman konfirmasi GET agar crawler link-preview WhatsApp tidak mengonsumsi
 * token magic-link sekali pakai sebelum pengguna benar-benar menekan tombol masuk.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);
  const tokenHash = requestUrl.searchParams.get("token_hash")?.trim();

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=konfigurasi", origin));
  }

  if (!tokenHash) {
    return NextResponse.redirect(
      new URL("/login?error=tautan_tidak_valid", origin)
    );
  }

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Masuk — Peta Perekonomian NU Sidoarjo</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: #edf5f1;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1e293b;
    }
    .card {
      width: 100%;
      max-width: 390px;
      background: #ffffff;
      border: 1px solid rgba(31, 110, 85, 0.14);
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 16px 36px -14px rgba(14, 45, 35, 0.18);
      text-align: center;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: 14px;
      background: #143e31;
      color: #ffffff;
      font-weight: 700;
      font-size: 18px;
      margin-bottom: 14px;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 18px;
      line-height: 1.3;
      color: #143e31;
    }
    p {
      margin: 0 0 22px;
      font-size: 13px;
      line-height: 1.55;
      color: #475569;
    }
    button {
      width: 100%;
      height: 44px;
      border: 0;
      border-radius: 12px;
      background: #1f6e55;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    button:hover {
      background: #143e31;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge" aria-hidden="true">NU</div>
    <h1>Peta Perekonomian NU Sidoarjo</h1>
    <p>Mengalihkan otomatis ke Dashboard Pemilik Usaha...</p>
    <form id="wa-login-form" method="POST" action="/auth/wa-login">
      <input type="hidden" name="token_hash" value="${escapeHtml(tokenHash)}" />
      <button type="submit">Masuk ke Dashboard</button>
    </form>
  </main>
  <script>
    window.addEventListener("DOMContentLoaded", function () {
      var form = document.getElementById("wa-login-form");
      if (form) form.submit();
    });
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

/** Verifikasi token magic-link hanya lewat POST dari interaksi pengguna. */
export async function POST(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);

  const redirectWithCookies = (
    targetPath: string,
    cookiesToApply: PendingCookie[]
  ) => {
    const response = NextResponse.redirect(new URL(targetPath, origin), 303);
    for (const { name, value, options } of cookiesToApply) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  if (!isSupabaseConfigured()) {
    return redirectWithCookies("/login?error=konfigurasi", []);
  }

  let tokenHash = "";
  try {
    const formData = await request.formData();
    tokenHash = String(formData.get("token_hash") ?? "").trim();
  } catch {
    tokenHash = "";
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

  let verifyResult = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: tokenHash,
  });

  if (verifyResult.error) {
    verifyResult = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: tokenHash,
    });
  }

  if (verifyResult.error) {
    console.error("[wa-login] verifyOtp gagal:", verifyResult.error.message);
    return redirectWithCookies("/login?error=tautan_kadaluarsa", pendingCookies);
  }

  if (pendingCookies.length === 0 && verifyResult.data?.session) {
    await supabase.auth.setSession({
      access_token: verifyResult.data.session.access_token,
      refresh_token: verifyResult.data.session.refresh_token,
    });
  }

  const user =
    verifyResult.data?.user ?? (await supabase.auth.getUser()).data.user;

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
