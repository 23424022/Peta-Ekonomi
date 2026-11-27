import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

const checkEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Alamat email tidak valid.")
    .transform((value) => value.toLowerCase()),
});

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  const parsed = checkEmailSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Format alamat email tidak valid.", 400);
  }

  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) {
    return jsonSuccess({ exists: false });
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("users")
      .select("id")
      .ilike("email", parsed.data.email)
      .limit(1)
      .maybeSingle();

    if (error) {
      return jsonSuccess({ exists: false });
    }

    return jsonSuccess({ exists: Boolean(data?.id) });
  } catch {
    return jsonSuccess({ exists: false });
  }
}
