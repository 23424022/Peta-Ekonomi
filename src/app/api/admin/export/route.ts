import { jsonError, requireAdmin } from "@/lib/auth/guards";
import {
  BUSINESS_SCALE_LABELS,
  EMPLOYEE_COUNT_RANGE_LABELS,
  INSTITUTIONAL_AFFILIATION_LABELS,
  LEGAL_STATUS_LABELS,
  MANAGER_ROLE_LABELS,
  PARTNERSHIP_NEED_LABELS,
  TARGET_MARKET_LABELS,
  isMissingExtendedSchemaError,
} from "@/lib/data/lpnu-taxonomy";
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
import type {
  BusinessScale,
  BusinessStatus,
  EmployeeCountRange,
  InstitutionalAffiliation,
  LegalStatus,
  ManagerRole,
  NuAffiliation,
  PartnershipNeed,
  TargetMarket,
} from "@/types/database";

export const runtime = "nodejs";

const VALID_STATUSES = new Set([
  "DRAFT",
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
  "Subkategori",
  "Skala Usaha (PP 7/2021)",
  "Dasar Klasifikasi Skala",
  "Nama Pemilik / PJ",
  "Peran Pengelola",
  "Status Verifikasi",
  "Afiliasi NU",
  "Afiliasi Kelembagaan",
  "Nama Lembaga / Pesantren",
  "Nomor WhatsApp",
  "Alamat Jalan",
  "Desa/Kelurahan",
  "Kecamatan",
  "Kabupaten",
  "Lintang (Latitude)",
  "Bujur (Longitude)",
  "Tahun Berdiri",
  "Rentang Tenaga Kerja",
  "Jangkauan Pasar",
  "Status Legalitas (Tanpa NIB Privat)",
  "Kebutuhan Kemitraan",
  "Rentang Harga",
  "Jam Operasional",
  "Acara yang Dilayani",
  "Status Data (Riil/Simulasi)",
  "Tanggal Pengajuan",
  "Tanggal Terverifikasi",
] as const;

const EXTENDED_EXPORT_SELECT = `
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
  subcategory,
  established_year,
  business_scale,
  scale_basis,
  institutional_affiliation,
  manager_role,
  institution_name,
  target_market,
  employee_count_range,
  legal_statuses,
  partnership_needs,
  is_simulation,
  category:categories!inner(id, name),
  district:districts!inner(id, name),
  village:villages!inner(id, name, type)
`;

const BASE_EXPORT_SELECT = `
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
`;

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

  const buildQuery = (useExtended: boolean) => {
    let query = admin
      .from("businesses")
      .select(useExtended ? EXTENDED_EXPORT_SELECT : BASE_EXPORT_SELECT)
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
    return query;
  };

  let { data, error } = await buildQuery(true);
  if (error && isMissingExtendedSchemaError(error)) {
    const fallback = await buildQuery(false);
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return jsonError(
      "INTERNAL_ERROR",
      "Gagal menyiapkan ekspor data usaha.",
      500
    );
  }

  const rows: TabularCell[][] = (
    (data ?? []) as unknown as Array<Record<string, unknown>>
  ).map((item, idx) => {
    const category = (
      Array.isArray(item.category) ? item.category[0] : item.category
    ) as { name?: string } | null;
    const district = (
      Array.isArray(item.district) ? item.district[0] : item.district
    ) as { name?: string } | null;
    const village = (
      Array.isArray(item.village) ? item.village[0] : item.village
    ) as { name?: string; type?: string } | null;
    const villagePrefix =
      village?.type === "KELURAHAN" ? "Kel. " : village ? "Desa " : "";
    const statusLabel =
      BUSINESS_STATUS_LABELS[item.status as BusinessStatus] ?? String(item.status);
    const affiliationLabel =
      NU_AFFILIATION_LABELS[item.nu_affiliation as NuAffiliation] ??
      String(item.nu_affiliation);
    const scaleLabel = item.business_scale
      ? BUSINESS_SCALE_LABELS[item.business_scale as BusinessScale] ??
        String(item.business_scale)
      : "-";
    const instAffLabel = item.institutional_affiliation
      ? INSTITUTIONAL_AFFILIATION_LABELS[
          item.institutional_affiliation as InstitutionalAffiliation
        ] ?? String(item.institutional_affiliation)
      : "-";
    const managerRoleLabel = item.manager_role
      ? MANAGER_ROLE_LABELS[item.manager_role as ManagerRole] ??
        String(item.manager_role)
      : "-";
    const empLabel = item.employee_count_range
      ? EMPLOYEE_COUNT_RANGE_LABELS[
          item.employee_count_range as EmployeeCountRange
        ] ?? String(item.employee_count_range)
      : "-";
    const marketLabel = item.target_market
      ? TARGET_MARKET_LABELS[item.target_market as TargetMarket] ??
        String(item.target_market)
      : "-";
    const legalText = Array.isArray(item.legal_statuses)
      ? (item.legal_statuses as LegalStatus[])
          .map((l) => LEGAL_STATUS_LABELS[l] ?? l)
          .join(", ")
      : "";
    const partnershipText = Array.isArray(item.partnership_needs)
      ? (item.partnership_needs as PartnershipNeed[])
          .map((p) => PARTNERSHIP_NEED_LABELS[p] ?? p)
          .join(", ")
      : "";
    const eventsText = Array.isArray(item.served_events)
      ? item.served_events.join(", ")
      : "";

    return [
      idx + 1,
      String(item.name ?? "-"),
      category?.name ?? "-",
      item.subcategory ? String(item.subcategory) : "-",
      scaleLabel,
      item.scale_basis ? String(item.scale_basis) : "-",
      String(item.owner_name ?? "-"),
      managerRoleLabel,
      statusLabel,
      affiliationLabel,
      instAffLabel,
      item.institution_name ? String(item.institution_name) : "-",
      String(item.whatsapp_number ?? "-"),
      String(item.address_street ?? "-"),
      village ? `${villagePrefix}${village.name}` : "-",
      district?.name ?? "-",
      String(item.regency ?? "Kabupaten Sidoarjo"),
      Number(Number(item.latitude).toFixed(6)),
      Number(Number(item.longitude).toFixed(6)),
      item.established_year ? Number(item.established_year) : "-",
      empLabel,
      marketLabel,
      legalText || "-",
      partnershipText || "-",
      item.price_range ? String(item.price_range) : "-",
      item.operational_hours ? String(item.operational_hours) : "-",
      eventsText || "-",
      item.is_simulation ? "Simulasi / Uji Coba" : "Data Riil",
      formatIndonesianDate(String(item.created_at)),
      item.verified_at ? formatIndonesianDate(String(item.verified_at)) : "-",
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
      centerColumns: [0, 4, 8, 9, 19, 27, 28, 29],
      rightColumns: [17, 18],
      minColWidths: {
        0: 6,
        1: 24,
        2: 18,
        3: 18,
        4: 18,
        6: 20,
        8: 17,
        13: 28,
        17: 14,
        18: 14,
      },
      maxColWidths: {
        0: 8,
        1: 32,
        13: 40,
        17: 16,
        18: 16,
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
