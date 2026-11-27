import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { ZodError } from "zod";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ApiErrorCode,
  ApiErrorResponse,
  ApiSuccessResponse,
} from "@/types/api";
import type { UserProfile } from "@/types/database";

export function jsonSuccess<T>(
  data: T,
  meta?: ApiSuccessResponse<T>["meta"],
  status = 200
) {
  const body: ApiSuccessResponse<T> = meta
    ? { success: true, data, meta }
    : { success: true, data };
  return NextResponse.json(body, { status });
}

export function jsonError(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: Record<string, string[]>
) {
  const body: ApiErrorResponse = {
    success: false,
    error: details ? { code, message, details } : { code, message },
  };
  return NextResponse.json(body, { status });
}

export function formatZodErrors(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }
  return details;
}

export interface AuthenticatedContext {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  user: User;
  profile: UserProfile;
}

export async function requireAuth(): Promise<
  | { ok: true; context: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: jsonError(
        "INTERNAL_ERROR",
        "Layanan database Supabase belum dikonfigurasi pada lingkungan server.",
        503
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: jsonError(
        "UNAUTHORIZED",
        "Silakan masuk ke akun Anda terlebih dahulu untuk melanjutkan.",
        401
      ),
    };
  }

  const hasServiceRole = isSupabaseServiceRoleConfigured();
  const selectColumns =
    "id, email, full_name, whatsapp_number, role, avatar_url, is_active, created_at, updated_at";

  let profile: UserProfile | null = null;
  let profileError: { message?: string } | null = null;

  if (hasServiceRole) {
    try {
      const adminClient = createSupabaseAdminClient();
      const res = await adminClient
        .from("users")
        .select(selectColumns)
        .eq("id", user.id)
        .maybeSingle<UserProfile>();
      profile = res.data;
      profileError = res.error;

      // Self-healing jika user auth belum tersinkron ke public.users
      if (!profile && !profileError) {
        const email = user.email ?? `${user.id}@pengguna.local`;
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        const rawCandidate =
          (typeof meta.full_name === "string" && meta.full_name.trim()) ||
          (typeof meta.name === "string" && meta.name.trim()) ||
          email.split("@")[0] ||
          "Warga NU";
        const safeFullName =
          rawCandidate.trim().length >= 2 ? rawCandidate.trim() : "Warga NU";

        const { data: createdProfile, error: createError } = await adminClient
          .from("users")
          .upsert(
            {
              id: user.id,
              email,
              full_name: safeFullName,
              whatsapp_number: null,
              role: "USER",
              is_active: true,
            },
            { onConflict: "id" }
          )
          .select(selectColumns)
          .single<UserProfile>();

        profile = createdProfile ?? null;
        profileError = createError;
      }
    } catch {
      profile = null;
      profileError = { message: "service_role_unavailable" };
    }
  }

  if (!profile) {
    const res = await supabase
      .from("users")
      .select(selectColumns)
      .eq("id", user.id)
      .maybeSingle<UserProfile>();
    if (res.data) {
      profile = res.data;
      profileError = null;
    } else if (!hasServiceRole) {
      profileError = res.error;
    }
  }

  if (profileError || !profile) {
    return {
      ok: false,
      response: jsonError(
        "UNAUTHORIZED",
        "Profil akun tidak ditemukan. Silakan masuk ulang.",
        401
      ),
    };
  }

  if (!profile.is_active) {
    return {
      ok: false,
      response: jsonError(
        "FORBIDDEN",
        "Akun Anda sedang dinonaktifkan oleh Admin LPNU.",
        403
      ),
    };
  }

  return {
    ok: true,
    context: { supabase, user, profile },
  };
}

export async function requireAdmin(): Promise<
  | { ok: true; context: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return authResult;
  }

  if (authResult.context.profile.role !== "ADMIN") {
    return {
      ok: false,
      response: jsonError(
        "FORBIDDEN",
        "Akses ditolak. Fitur ini hanya tersedia untuk Admin PCNU/LPNU.",
        403
      ),
    };
  }

  return authResult;
}
