import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { revalidatePublicBusinessData } from "@/lib/data/public-businesses";
import { notifyAdminsNewSubmission } from "@/lib/notifications/dispatch";
import {
  safeDeleteBusinessRag,
  safeSyncBusinessRag,
} from "@/lib/rag/ingest";
import {
  PRIVATE_DOCS_BUCKET,
  PUBLIC_PHOTOS_BUCKET,
} from "@/lib/storage/business-storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateBusinessSchema } from "@/lib/validations/business";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return jsonError("INTERNAL_ERROR", "Supabase belum dikonfigurasi.", 503);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  const supabase = await createSupabaseServerClient();

  const BASE_GET_SELECT = `
      id,
      owner_id,
      name,
      owner_name,
      address_street,
      regency,
      latitude,
      longitude,
      whatsapp_number,
      description,
      nu_affiliation,
      operational_hours,
      price_range,
      social_media_links,
      google_maps_url,
      served_events,
      status,
      verified_at,
      category:categories!inner(id, name, slug, icon_name, marker_color, sort_order, is_active),
      district:districts!inner(id, code, name, center_lat, center_lng),
      village:villages!inner(id, district_id, name, type),
      photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at)
  `;

  const EXT_GET_SELECT = `
      id,
      owner_id,
      name,
      owner_name,
      address_street,
      regency,
      latitude,
      longitude,
      whatsapp_number,
      description,
      nu_affiliation,
      operational_hours,
      price_range,
      social_media_links,
      google_maps_url,
      served_events,
      status,
      verified_at,
      subcategory,
      established_year,
      business_scale,
      scale_basis,
      institutional_affiliation,
      manager_role,
      institution_name,
      products_summary,
      production_capacity,
      target_market,
      employee_count_range,
      legal_statuses,
      partnership_needs,
      partnership_note,
      show_whatsapp_public,
      show_employee_public,
      is_simulation,
      last_data_confirmed_at,
      category:categories!inner(id, name, slug, icon_name, marker_color, sort_order, is_active),
      district:districts!inner(id, code, name, center_lat, center_lng),
      village:villages!inner(id, district_id, name, type),
      photos:business_photos(id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type, created_at)
  `;

  // Query detail publik/terotorisasi; tidak pernah menyentuh business_private_docs
  let { data, error } = await supabase
    .from("businesses")
    .select(EXT_GET_SELECT)
    .eq("id", id)
    .single();

  if (error && isMissingExtendedSchemaError(error)) {
    const fallback = await supabase
      .from("businesses")
      .select(BASE_GET_SELECT)
      .eq("id", id)
      .single();
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error || !data) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  const rawData = data as unknown as Record<string, unknown>;
  const rawPhotos = Array.isArray(rawData.photos) ? rawData.photos : [];
  const sortedPhotos = [...rawPhotos].sort(
    (a: { sort_order?: number }, b: { sort_order?: number }) =>
      (a.sort_order ?? 99) - (b.sort_order ?? 99)
  );

  // Periksa apakah pemanggil adalah pemilik atau admin untuk menghormati kontrol privasi kontak/tenaga kerja
  let isOwnerOrAdmin = false;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      if (user.id === String(rawData.owner_id)) {
        isOwnerOrAdmin = true;
      } else if (isSupabaseServiceRoleConfigured()) {
        const admin = createSupabaseAdminClient();
        const { data: uProf } = await admin
          .from("users")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        if (uProf?.role === "ADMIN") isOwnerOrAdmin = true;
      }
    }
  } catch {
    isOwnerOrAdmin = false;
  }

  const showWhatsappPublic =
    typeof rawData.show_whatsapp_public === "boolean"
      ? rawData.show_whatsapp_public
      : true;
  const showEmployeePublic =
    typeof rawData.show_employee_public === "boolean"
      ? rawData.show_employee_public
      : true;

  return jsonSuccess({
    ...rawData,
    whatsapp_number:
      isOwnerOrAdmin || showWhatsappPublic ? rawData.whatsapp_number : "",
    employee_count_range:
      isOwnerOrAdmin || showEmployeePublic
        ? rawData.employee_count_range ?? null
        : null,
    latitude: Number(rawData.latitude),
    longitude: Number(rawData.longitude),
    photos: sortedPhotos,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = updateBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data pembaruan usaha tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const { supabase, user, profile } = auth.context;

  const { data: existing, error: fetchError } = await supabase
    .from("businesses")
    .select("id, owner_id, name, status, verified_at")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  if (existing.owner_id !== user.id && profile.role !== "ADMIN") {
    return jsonError(
      "FORBIDDEN",
      "Anda tidak memiliki izin mengubah data usaha milik pengguna lain.",
      403
    );
  }

  const input = parsed.data;
  const updateFields: Record<string, unknown> = {};

  const scalarKeys = [
    "name",
    "owner_name",
    "category_id",
    "district_id",
    "village_id",
    "address_street",
    "latitude",
    "longitude",
    "whatsapp_number",
    "description",
    "nu_affiliation",
    "operational_hours",
    "price_range",
    "social_media_links",
    "google_maps_url",
    "served_events",
  ] as const;

  const extendedScalarKeys = [
    "subcategory",
    "established_year",
    "business_scale",
    "scale_basis",
    "institutional_affiliation",
    "manager_role",
    "institution_name",
    "products_summary",
    "production_capacity",
    "target_market",
    "employee_count_range",
    "legal_statuses",
    "partnership_needs",
    "partnership_note",
    "show_whatsapp_public",
    "show_employee_public",
    "consent_data_processing",
    "consent_public_display",
  ] as const;

  for (const key of scalarKeys) {
    if (input[key] !== undefined) {
      updateFields[key] = input[key] === "" ? null : input[key];
    }
  }

  const extendedUpdateFields: Record<string, unknown> = {};
  for (const key of extendedScalarKeys) {
    if (input[key] !== undefined) {
      extendedUpdateFields[key] = input[key] === "" ? null : input[key];
    }
  }

  if (input.consent_data_processing && input.consent_public_display) {
    extendedUpdateFields.consent_accepted_at = new Date().toISOString();
  }
  if (input.confirm_data_accurate) {
    extendedUpdateFields.last_data_confirmed_at = new Date().toISOString();
  }
  if (profile.role === "ADMIN" && input.is_simulation !== undefined) {
    extendedUpdateFields.is_simulation = Boolean(input.is_simulation);
  }

  if (input.latitude !== undefined || input.longitude !== undefined) {
    extendedUpdateFields.needs_map_pin = false;
  }

  Object.assign(updateFields, extendedUpdateFields);

  let useAdminDirectReactivate = false;

  if (profile.role !== "ADMIN") {
    if (input.deactivate) {
      updateFields.status = "INACTIVE";
    } else if (input.reactivate && existing.status === "INACTIVE") {
      if (
        Boolean(existing.verified_at) &&
        Object.keys(updateFields).length === 0 &&
        isSupabaseServiceRoleConfigured()
      ) {
        updateFields.status = "APPROVED";
        useAdminDirectReactivate = true;
      } else {
        updateFields.status = "PENDING";
      }
    } else if (
      input.resubmit &&
      (existing.status === "REVISION" || existing.status === "INACTIVE")
    ) {
      updateFields.status = "PENDING";
    }
  } else {
    if (input.deactivate) {
      updateFields.status = "INACTIVE";
    } else if (input.reactivate && existing.status === "INACTIVE") {
      updateFields.status = "APPROVED";
      updateFields.verified_at = new Date().toISOString();
    }
  }

  let updatedRow = existing;
  if (Object.keys(updateFields).length > 0) {
    const writeClient = useAdminDirectReactivate
      ? createSupabaseAdminClient()
      : supabase;
    let { data, error: updateError } = await writeClient
      .from("businesses")
      .update(updateFields)
      .eq("id", id)
      .select("id, owner_id, name, status, verified_at")
      .single();

    if (updateError && isMissingExtendedSchemaError(updateError)) {
      const baseOnlyUpdate = { ...updateFields };
      for (const k of [
        "subcategory",
        "established_year",
        "business_scale",
        "scale_basis",
        "institutional_affiliation",
        "manager_role",
        "institution_name",
        "products_summary",
        "production_capacity",
        "target_market",
        "employee_count_range",
        "legal_statuses",
        "partnership_needs",
        "partnership_note",
        "show_whatsapp_public",
        "show_employee_public",
        "consent_data_processing",
        "consent_public_display",
        "consent_accepted_at",
        "is_simulation",
        "last_data_confirmed_at",
        "needs_map_pin",
      ]) {
        delete baseOnlyUpdate[k];
      }
      if (Object.keys(baseOnlyUpdate).length > 0) {
        const fallbackUpd = await writeClient
          .from("businesses")
          .update(baseOnlyUpdate)
          .eq("id", id)
          .select("id, owner_id, name, status, verified_at")
          .single();
        data = fallbackUpd.data;
        updateError = fallbackUpd.error;
      } else {
        data = existing;
        updateError = null;
      }
    }

    if (updateError || !data) {
      return jsonError(
        "VALIDATION_ERROR",
        updateError?.message ?? "Gagal memperbarui data usaha.",
        400
      );
    }
    updatedRow = data;

    if (useAdminDirectReactivate) {
      await writeClient.from("verification_logs").insert({
        business_id: id,
        actor_id: user.id,
        old_status: existing.status,
        new_status: "APPROVED",
        note: "Usaha diaktifkan kembali oleh pemilik.",
      });
    }
  }

  // Sinkronisasi galeri foto secara diff-based agar tidak melanggar unique (business_id, storage_path)
  if (input.photos && input.photos.length > 0) {
    const { data: currentPhotos, error: fetchPhotosErr } = await supabase
      .from("business_photos")
      .select("id, storage_path, sort_order")
      .eq("business_id", id);

    if (fetchPhotosErr) {
      return jsonError(
        "INTERNAL_ERROR",
        "Gagal memeriksa daftar foto usaha saat ini.",
        500
      );
    }

    const existingList = currentPhotos ?? [];
    const incomingByPath = new Map(
      input.photos.map((p) => [p.storage_path, p])
    );
    const existingByPath = new Map(
      existingList.map((p) => [p.storage_path, p])
    );

    const toAdd = input.photos.filter(
      (p) => !existingByPath.has(p.storage_path)
    );
    const toRemove = existingList.filter(
      (p) => !incomingByPath.has(p.storage_path)
    );
    const toReorder = existingList.filter((p) => {
      const next = incomingByPath.get(p.storage_path);
      return Boolean(next && next.sort_order !== p.sort_order);
    });

    const insertPhotos = async (rows: typeof toAdd) => {
      if (rows.length === 0) return null;
      const { error } = await supabase.from("business_photos").insert(
        rows.map((p) => ({
          business_id: id,
          storage_path: p.storage_path,
          public_url: p.public_url,
          sort_order: p.sort_order,
          file_size_bytes: p.file_size_bytes,
          mime_type: p.mime_type,
        }))
      );
      return error;
    };

    const deletePhotoIds = async (ids: string[]) => {
      if (ids.length === 0) return null;
      const { error } = await supabase
        .from("business_photos")
        .delete()
        .in("id", ids);
      return error;
    };

    if (toAdd.length > 0 || toRemove.length > 0) {
      const keptCount = existingList.length - toRemove.length;

      if (keptCount >= 1) {
        const delErr = await deletePhotoIds(toRemove.map((p) => p.id));
        if (delErr) {
          return jsonError(
            "VALIDATION_ERROR",
            delErr.message ?? "Gagal menghapus foto lama.",
            400
          );
        }
        const addErr = await insertPhotos(toAdd);
        if (addErr) {
          return jsonError(
            "VALIDATION_ERROR",
            addErr.message ?? "Gagal menyimpan foto baru.",
            400
          );
        }
      } else {
        // Seluruh foto lama diganti baru: sisakan 1 dulu agar tidak melanggar trigger minimal 1 foto
        if (toRemove.length > 1) {
          const delPartialErr = await deletePhotoIds(
            toRemove.slice(1).map((p) => p.id)
          );
          if (delPartialErr) {
            return jsonError(
              "VALIDATION_ERROR",
              delPartialErr.message ?? "Gagal menghapus foto lama.",
              400
            );
          }
        }

        if (toAdd.length > 0) {
          const addFirstErr = await insertPhotos([toAdd[0]]);
          if (addFirstErr) {
            return jsonError(
              "VALIDATION_ERROR",
              addFirstErr.message ?? "Gagal menyimpan foto baru.",
              400
            );
          }
        }

        if (toRemove.length > 0) {
          const delLastErr = await deletePhotoIds([toRemove[0].id]);
          if (delLastErr) {
            return jsonError(
              "VALIDATION_ERROR",
              delLastErr.message ?? "Gagal menghapus foto lama terakhir.",
              400
            );
          }
        }

        if (toAdd.length > 1) {
          const addRestErr = await insertPhotos(toAdd.slice(1));
          if (addRestErr) {
            return jsonError(
              "VALIDATION_ERROR",
              addRestErr.message ?? "Gagal menyimpan sisa foto baru.",
              400
            );
          }
        }
      }
    }

    for (const existingPhoto of toReorder) {
      const nextSort = incomingByPath.get(existingPhoto.storage_path)!.sort_order;
      const { error: reorderErr } = await supabase
        .from("business_photos")
        .update({ sort_order: nextSort })
        .eq("id", existingPhoto.id);
      if (reorderErr) {
        return jsonError(
          "VALIDATION_ERROR",
          reorderErr.message ?? "Gagal memperbarui urutan foto.",
          400
        );
      }
    }
  }

  // Perbarui NIB privat jika disertakan
  if (input.private_doc) {
    const { error: nibError } = await supabase
      .from("business_private_docs")
      .upsert({
        business_id: id,
        nib_number: input.private_doc.nib_number ?? null,
        nib_document_path: input.private_doc.nib_document_path ?? null,
        uploaded_by: user.id,
      });

    // Sebelumnya error di sini diabaikan, jadi pengguna melihat "tersimpan" padahal NIB gagal disimpan.
    if (nibError) {
      return jsonError(
        "VALIDATION_ERROR",
        "Data usaha tersimpan, tetapi nomor/berkas NIB gagal disimpan. Coba simpan sekali lagi.",
        400
      );
    }
  }

  const { data: finalRow } = await supabase
    .from("businesses")
    .select("id, name, status, latest_review_note, updated_at")
    .eq("id", id)
    .single();

  if (
    (existing.status === "APPROVED" || existing.status === "INACTIVE") &&
    finalRow?.status === "PENDING" &&
    profile.role !== "ADMIN"
  ) {
    await notifyAdminsNewSubmission({
      businessId: id,
      businessName: finalRow.name,
      ownerName: profile.full_name,
      isReverification: true,
    });
  }

  revalidatePublicBusinessData(id);
  void safeSyncBusinessRag(id);

  return jsonSuccess(finalRow ?? updatedRow);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  const { supabase, user, profile } = auth.context;
  const { data: existing } = await supabase
    .from("businesses")
    .select("id, owner_id, name")
    .eq("id", id)
    .single();

  if (!existing) {
    return jsonError("NOT_FOUND", "Data usaha tidak ditemukan.", 404);
  }

  if (existing.owner_id !== user.id && profile.role !== "ADMIN") {
    return jsonError(
      "FORBIDDEN",
      "Anda tidak memiliki izin menghapus usaha milik pengguna lain.",
      403
    );
  }

  const adminClient = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : supabase;
  const { data: photos } = await adminClient
    .from("business_photos")
    .select("storage_path")
    .eq("business_id", id);

  const { data: privateDoc } = await adminClient
    .from("business_private_docs")
    .select("nib_document_path")
    .eq("business_id", id)
    .maybeSingle();

  const { error: deleteErr } = await supabase
    .from("businesses")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    return jsonError("INTERNAL_ERROR", "Gagal menghapus data usaha.", 500);
  }

  // Bersihkan objek storage terkait
  try {
    const photoPaths = (photos ?? []).map((p) => p.storage_path).filter(Boolean);
    if (photoPaths.length > 0) {
      await adminClient.storage.from(PUBLIC_PHOTOS_BUCKET).remove(photoPaths);
    }
    if (privateDoc?.nib_document_path) {
      await adminClient.storage
        .from(PRIVATE_DOCS_BUCKET)
        .remove([privateDoc.nib_document_path]);
    }
  } catch {
    // Abaikan kegagalan pembersihan storage pasca-hapus record
  }

  if (profile.role === "ADMIN") {
    try {
      await adminClient.from("activity_logs").insert({
        actor_id: user.id,
        action: "DELETE_BUSINESS",
        entity_type: "businesses",
        entity_id: id,
        metadata: { business_name: existing.name },
      });
    } catch {
      // Abaikan jika logging gagal
    }
  }

  revalidatePublicBusinessData(id);
  void safeDeleteBusinessRag(id);

  return jsonSuccess({ deleted: true, id });
}
