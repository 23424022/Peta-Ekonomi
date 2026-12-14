import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import { revalidatePublicBusinessData } from "@/lib/data/public-businesses";
import {
  dispatchUserNotification,
  notifyAdminsNewSubmission,
} from "@/lib/notifications/dispatch";
import { buildSubmissionReceivedEmail } from "@/lib/notifications/email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import { createBusinessSchema } from "@/lib/validations/business";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user, profile } = auth.context;

  if (!profile.whatsapp_number || profile.whatsapp_number.trim() === "") {
    return jsonError(
      "WHATSAPP_REQUIRED",
      "Harap lengkapi nomor WhatsApp pada profil Anda sebelum mendaftarkan usaha.",
      403
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = createBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data pengajuan usaha tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const input = parsed.data;

  // Pastikan seluruh path foto berasal dari folder milik pengguna (kecuali ADMIN)
  if (profile.role !== "ADMIN") {
    const hasInvalidPhotoPath = input.photos.some(
      (p) => !p.storage_path.startsWith(`${user.id}/`)
    );
    if (hasInvalidPhotoPath) {
      return jsonError(
        "FORBIDDEN",
        "Path foto usaha tidak sesuai dengan akun pengunggah.",
        403
      );
    }

    if (
      input.private_doc?.nib_document_path &&
      !input.private_doc.nib_document_path.startsWith(`${user.id}/`)
    ) {
      return jsonError(
        "FORBIDDEN",
        "Path dokumen NIB tidak sesuai dengan akun pengunggah.",
        403
      );
    }
  }

  // Cek batas maksimal 10 usaha untuk non-admin sebelum insert
  if (profile.role !== "ADMIN") {
    const { count } = await supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id);

    if ((count ?? 0) >= 10) {
      return jsonError(
        "MAX_BUSINESSES_REACHED",
        "Batas maksimal pengajuan usaha per akun (10 usaha) telah tercapai.",
        403
      );
    }
  }

  // 1. Insert data inti usaha (trigger DB menangani validasi desa, PENDING, & upgrade role)
  const baseInsertPayload = {
    owner_id: user.id,
    category_id: input.category_id,
    district_id: input.district_id,
    village_id: input.village_id,
    name: input.name,
    owner_name: input.owner_name,
    address_street: input.address_street,
    latitude: input.latitude,
    longitude: input.longitude,
    whatsapp_number: input.whatsapp_number,
    description: input.description,
    nu_affiliation: input.nu_affiliation,
    operational_hours: input.operational_hours || null,
    price_range: input.price_range || null,
    social_media_links: input.social_media_links ?? {},
    google_maps_url: input.google_maps_url || null,
    served_events: input.served_events ?? [],
  };

  const extendedInsertPayload = {
    ...baseInsertPayload,
    subcategory: input.subcategory || null,
    established_year: input.established_year ?? null,
    business_scale: input.business_scale ?? null,
    scale_basis: input.scale_basis || null,
    institutional_affiliation: input.institutional_affiliation ?? null,
    manager_role: input.manager_role ?? null,
    institution_name: input.institution_name || null,
    products_summary: input.products_summary || null,
    production_capacity: input.production_capacity || null,
    target_market: input.target_market ?? null,
    employee_count_range: input.employee_count_range ?? null,
    legal_statuses: input.legal_statuses ?? [],
    partnership_needs: input.partnership_needs ?? [],
    partnership_note: input.partnership_note || null,
    show_whatsapp_public: input.show_whatsapp_public ?? true,
    show_employee_public: input.show_employee_public ?? true,
    consent_data_processing: Boolean(input.consent_data_processing),
    consent_public_display: Boolean(input.consent_public_display),
    consent_accepted_at:
      input.consent_data_processing && input.consent_public_display
        ? new Date().toISOString()
        : null,
    is_simulation: profile.role === "ADMIN" ? Boolean(input.is_simulation) : false,
    last_data_confirmed_at: new Date().toISOString(),
  };

  let { data: createdBusiness, error: insertError } = await supabase
    .from("businesses")
    .insert(extendedInsertPayload)
    .select("id, name, status, created_at")
    .single();

  if (insertError && isMissingExtendedSchemaError(insertError)) {
    const fallbackRes = await supabase
      .from("businesses")
      .insert(baseInsertPayload)
      .select("id, name, status, created_at")
      .single();
    createdBusiness = fallbackRes.data;
    insertError = fallbackRes.error;
  }

  if (insertError || !createdBusiness) {
    return jsonError(
      "VALIDATION_ERROR",
      insertError?.message ?? "Gagal menyimpan pengajuan usaha baru.",
      400
    );
  }

  // 2. Simpan foto usaha (1-3 foto)
  const photoRows = input.photos.map((photo) => ({
    business_id: createdBusiness.id,
    storage_path: photo.storage_path,
    public_url: photo.public_url,
    sort_order: photo.sort_order,
    file_size_bytes: photo.file_size_bytes,
    mime_type: photo.mime_type,
  }));

  const { error: photosError } = await supabase
    .from("business_photos")
    .insert(photoRows);

  if (photosError) {
    // Rollback record usaha jika insert foto gagal agar tidak ada usaha tanpa foto
    const rollbackClient = isSupabaseServiceRoleConfigured()
      ? createSupabaseAdminClient()
      : supabase;
    await rollbackClient.from("businesses").delete().eq("id", createdBusiness.id);

    return jsonError(
      "VALIDATION_ERROR",
      photosError.message ?? "Gagal menyimpan foto usaha.",
      400
    );
  }

  // 3. Simpan dokumen NIB privat secara terpisah (jika diisi pemilik)
  if (
    input.private_doc &&
    (input.private_doc.nib_number || input.private_doc.nib_document_path)
  ) {
    const { error: nibError } = await supabase
      .from("business_private_docs")
      .upsert({
        business_id: createdBusiness.id,
        nib_number: input.private_doc.nib_number ?? null,
        nib_document_path: input.private_doc.nib_document_path ?? null,
        uploaded_by: user.id,
      });

    if (nibError) {
      const rollbackClient = isSupabaseServiceRoleConfigured()
        ? createSupabaseAdminClient()
        : supabase;
      await rollbackClient
        .from("businesses")
        .delete()
        .eq("id", createdBusiness.id);
      return jsonError(
        "VALIDATION_ERROR",
        "Gagal menyimpan dokumen NIB privat.",
        400
      );
    }
  }

  // 4. Kirim notifikasi multi-kanal ke pemilik & admin
  const emailPayload = buildSubmissionReceivedEmail(
    profile.full_name,
    createdBusiness.name
  );

  await Promise.allSettled([
    dispatchUserNotification({
      userId: user.id,
      type: "BUSINESS_SUBMITTED",
      title: "Pengajuan Usaha Diterima",
      body: `Usaha "${createdBusiness.name}" berhasil dikirim dan sedang menunggu verifikasi Admin LPNU.`,
      linkUrl: `/dashboard/usaha`,
      metadata: { business_id: createdBusiness.id },
      email: {
        to: profile.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
      },
    }),
    notifyAdminsNewSubmission({
      businessId: createdBusiness.id,
      businessName: createdBusiness.name,
      ownerName: profile.full_name,
    }),
  ]);

  revalidatePublicBusinessData(createdBusiness.id);

  return jsonSuccess(createdBusiness, undefined, 201);
}
