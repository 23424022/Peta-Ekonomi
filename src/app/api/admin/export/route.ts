import { jsonError, requireAdmin } from "@/lib/auth/guards";
import {
  buildCsvWithBom,
  buildSimpleXlsx,
  type TabularCell,
} from "@/lib/export/tabular-export";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import {
  BUSINESS_STATUS_LABELS,
  NU_AFFILIATION_LABELS,
  formatIndonesianDate,
} from "@/lib/utils";
import type { BusinessStatus, NuAffiliation } from "@/types/database";

export const runtime = "nodejs";

const VALID_STATUSES = new Set([
  "PENDING",
  "APPROVED",
  "REVISION",
  "REJECTED",
  "INACTIVE",
]);

const EXPORT_HEADERS = [
  "No",
  "Nama Usaha",
  "Kategori",
  "Nama Pemilik",
  "Status Verifikasi",
  "Afiliasi NU",
  "Nomor WhatsApp",
  "Alamat Jalan",
  "Desa/Kelurahan",
  "Kecamatan",
  "Kabupaten",
  "Lintang (Latitude)",
  "Bujur (Longitude)",
  "Rentang Harga",
  "Jam Operasional",
  "Acara yang Dilayani",
  "Tanggal Pengajuan",
  "Tanggal Terverifikasi",
] as const;

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const status = searchParams.get("status")?.trim();
  const districtId = searchParams.get("district_id")?.trim();
  const categoryId = searchParams.get("category_id")?.trim();

  const admin = isSupabaseServiceRoleConfigured()
    ? createSupabaseAdminClient()
    : auth.context.supabase;
  // Ekspor tidak pernah menyertakan dokumen NIB privat
  let query = admin
    .from("businesses")
    .select(
      `
      id,
      name,
      owner_name,
      status,
      nu_affiliation,
      whatsapp_number,
      address_street,
      regency,
      latitude,
      longitude,
      price_range,
      operational_hours,
      served_events,
      created_at,
      verified_at,
      category:categories!inner(id, name),
      district:districts!inner(id, name),
      village:villages!inner(id, name, type)
      `
    )
    .order("created_at", { ascending: false })
    .limit(5000);

  if (status && VALID_STATUSES.has(status)) {
    query = query.eq("status", status);
  }
  if (districtId) {
    query = query.eq("district_id", districtId);
  }
  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }

  const { data, error } = await query;

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal menyiapkan ekspor data usaha.",
      500
    );
  }

  const rows: TabularCell[][] = (data ?? []).map((item, idx) => {
    const category = Array.isArray(item.category)
      ? item.category[0]
      : item.category;
    const district = Array.isArray(item.district)
      ? item.district[0]
      : item.district;
    const village = Array.isArray(item.village) ? item.village[0] : item.village;
    const villagePrefix =
      village?.type === "KELURAHAN" ? "Kel. " : village ? "Desa " : "";
    const statusLabel =
      BUSINESS_STATUS_LABELS[item.status as BusinessStatus] ?? item.status;
    const affiliationLabel =
      NU_AFFILIATION_LABELS[item.nu_affiliation as NuAffiliation] ??
      item.nu_affiliation;
    const eventsText = Array.isArray(item.served_events)
      ? item.served_events.join(", ")
      : "";

    return [
      idx + 1,
      item.name,
      category?.name ?? "-",
      item.owner_name,
      statusLabel,
      affiliationLabel,
      item.whatsapp_number,
      item.address_street,
      village ? `${villagePrefix}${village.name}` : "-",
      district?.name ?? "-",
      item.regency,
      Number(Number(item.latitude).toFixed(6)),
      Number(Number(item.longitude).toFixed(6)),
      item.price_range ?? "-",
      item.operational_hours ?? "-",
      eventsText || "-",
      formatIndonesianDate(item.created_at),
      item.verified_at ? formatIndonesianDate(item.verified_at) : "-",
    ];
  });

  await admin.from("activity_logs").insert({
    actor_id: auth.context.user.id,
    action: "DATA_EXPORTED",
    entity_type: "SYSTEM",
    entity_id: null,
    metadata: {
      format,
      total_rows: rows.length,
      filters: {
        status: status || "ALL",
        district_id: districtId || null,
        category_id: categoryId || null,
      },
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "xlsx") {
    const statusFilterLabel =
      status && VALID_STATUSES.has(status)
        ? BUSINESS_STATUS_LABELS[status as BusinessStatus] ?? status
        : "Semua Status";
    const buffer = buildSimpleXlsx("Peta Perekonomian NU", EXPORT_HEADERS, rows, {
      title: "LAPORAN DATA USAHA — PETA PEREKONOMIAN NU SIDOARJO",
      subtitle: `Diekspor: ${formatIndonesianDate(new Date().toISOString())} • Total Data: ${rows.length} usaha • Filter Status: ${statusFilterLabel} • Dokumen NIB privat dikecualikan`,
      centerColumns: [0, 4, 5, 16, 17],
      rightColumns: [11, 12],
      minColWidths: {
        0: 6,
        1: 24,
        2: 18,
        3: 20,
        4: 17,
        5: 16,
        6: 16,
        7: 30,
        8: 18,
        9: 15,
        10: 19,
        11: 14,
        12: 14,
        13: 22,
        14: 26,
        15: 20,
        16: 16,
        17: 16,
      },
      maxColWidths: {
        0: 8,
        1: 32,
        7: 40,
        11: 16,
        12: 16,
        14: 34,
      },
    });
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="peta-perekonomian-nu-sidoarjo-${stamp}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csvBuffer = buildCsvWithBom(EXPORT_HEADERS, rows);
  return new Response(new Uint8Array(csvBuffer), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="peta-perekonomian-nu-sidoarjo-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
