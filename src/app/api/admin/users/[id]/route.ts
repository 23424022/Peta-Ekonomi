import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAdmin,
} from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";

import { ADMIN_USERNAME_REGEX } from "@/lib/validations/auth";

const uuidSchema = z.string().uuid();

const updateUserSchema = z
  .object({
    role: z.enum(["USER", "PEMILIK_USAHA", "ADMIN"]).optional(),
    is_active: z.boolean().optional(),
    username: z
      .union([
        z
          .string()
          .trim()
          .transform((v) => v.toLowerCase())
          .refine(
            (v) => ADMIN_USERNAME_REGEX.test(v),
            "Username hanya boleh huruf kecil, angka, titik, garis bawah, atau strip (3-32 karakter)."
          ),
        z.literal(""),
        z.null(),
      ])
      .optional(),
  })
  .refine(
    (v) =>
      v.role !== undefined ||
      v.is_active !== undefined ||
      v.username !== undefined,
    {
      message:
        "Minimal satu perubahan peran, username, atau status aktif wajib diisi.",
    }
  );

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Pengguna tidak ditemukan.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      "Data pembaruan pengguna tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  if (id === auth.context.user.id) {
    if (parsed.data.is_active === false) {
      return jsonError(
        "VALIDATION_ERROR",
        "Anda tidak dapat menonaktifkan akun admin Anda sendiri.",
        400
      );
    }
    if (parsed.data.role && parsed.data.role !== "ADMIN") {
      return jsonError(
        "VALIDATION_ERROR",
        "Anda tidak dapat menurunkan peran admin Anda sendiri.",
        400
      );
    }
  }

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  const { data: existing } = await admin
    .from("users")
    .select("id, full_name, email, role, is_active")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return jsonError("NOT_FOUND", "Pengguna tidak ditemukan.", 404);
  }

  const updates: {
    role?: string;
    is_active?: boolean;
    username?: string | null;
  } = {};
  if (parsed.data.role !== undefined) updates.role = parsed.data.role;
  if (parsed.data.is_active !== undefined) updates.is_active = parsed.data.is_active;
  if (parsed.data.username !== undefined) {
    updates.username =
      parsed.data.username === "" ? null : parsed.data.username;
  }

  const { data: updated, error } = await admin
    .from("users")
    .update(updates)
    .eq("id", id)
    .select(
      "id, email, username, full_name, whatsapp_number, role, avatar_url, is_active, created_at, updated_at"
    )
    .single();

  if (error || !updated) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal memperbarui akun pengguna.",
      500
    );
  }

  await admin.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "USER_UPDATED",
    entity_type: "USER",
    entity_id: id,
    metadata: {
      target_email: existing.email,
      previous: { role: existing.role, is_active: existing.is_active },
      next: updates,
    },
  });

  return jsonSuccess(updated);
}
