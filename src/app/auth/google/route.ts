import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import {
  getSupabasePublicEnv,
  isSupabaseConfigured,
} from "@/lib/supabase/env";

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

function sanitizeNextPath(raw: string | null): string {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.startsWith("/admin")
  ) {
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

function dedupeCookies(cookies: PendingCookie[]): PendingCookie[] {
  const map = new Map<string, PendingCookie>();
  for (const item of cookies) {
    map.set(item.name, item);
  }
  return Array.from(map.values());
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = resolveOrigin(request, requestUrl);
  const isHttps = origin.startsWith("https://");
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));
  const mode = requestUrl.searchParams.get("mode");
  const errorBase = mode === "register" ? "/register" : "/login";

  const makeRedirect = (target: string | URL, cookies: PendingCookie[] = []) => {
    const res = NextResponse.redirect(
      target instanceof URL ? target : new URL(target, origin)
    );
    res.headers.set("Cache-Control", "no-store");
    for (const { name, value, options } of dedupeCookies(cookies)) {
      res.cookies.set(name, value, {
        ...options,
        path: "/",
        sameSite: "lax",
        secure: isHttps,
      });
    }
    return res;
  };

  if (!isSupabaseConfigured()) {
    return makeRedirect(`${errorBase}?error=konfigurasi`);
  }

  const pendingCookies: PendingCookie[] = [];
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieOptions: CookieOptions = {
    path: "/",
    sameSite: "lax",
    secure: isHttps,
  };

  const supabase = createServerClient(url, anonKey, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: PendingCookie[]) {
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  const redirectTo = `${origin}/auth/callback`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: true,
    },
  });

  if (error || !data?.url) {
    const errUrl = new URL(errorBase, origin);
    errUrl.searchParams.set("error", "oauth_gagal");
    const detail = error?.message?.trim().slice(0, 180);
    if (detail) {
      errUrl.searchParams.set("detail", detail);
    }
    return makeRedirect(errUrl, pendingCookies);
  }

  const response = makeRedirect(data.url, pendingCookies);
  response.cookies.set("nu_auth_next", nextPath, {
    path: "/",
    maxAge: 600,
    sameSite: "lax",
    httpOnly: true,
    secure: isHttps,
  });
  return response;
}
