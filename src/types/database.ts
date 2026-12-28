export type UserRole = "USER" | "PEMILIK_USAHA" | "ADMIN";

export type BusinessStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REVISION"
  | "REJECTED"
  | "INACTIVE";

export type BusinessSource = "mandiri" | "sitasnuda";

export type NuAffiliation = "WARGA_NU" | "SIMPATISAN_NU" | "MITRA_NON_NU";

export type VillageType = "DESA" | "KELURAHAN";

export type ServedEvent = "Wisuda" | "Pengajian" | "Haul" | "Hajatan";

export type BusinessScale =
  | "MIKRO"
  | "KECIL"
  | "MENENGAH"
  | "BESAR"
  | "STARTUP";

export type InstitutionalAffiliation =
  | "WARGA_NAHDLIYIN"
  | "PENGURUS_NU"
  | "BADAN_OTONOM"
  | "LEMBAGA_NU"
  | "PESANTREN"
  | "KOPERASI_BMT"
  | "MITRA_NON_NU";

export type ManagerRole =
  | "PEMILIK_LANGSUNG"
  | "PENGELOLA"
  | "PENGURUS_LEMBAGA";

export type TargetMarket =
  | "LOKAL_DESA"
  | "KABUPATEN_SIDOARJO"
  | "JAWA_TIMUR"
  | "NASIONAL"
  | "EKSPOR";

export type EmployeeCountRange = "1_4" | "5_19" | "20_99" | "100_PLUS";

export type LegalStatus =
  | "NIB"
  | "PIRT"
  | "HALAL"
  | "BPOM"
  | "BADAN_HUKUM"
  | "BELUM_ADA";

export type PartnershipNeed =
  | "BAHAN_BAKU"
  | "PEMASOK"
  | "DISTRIBUTOR"
  | "TENAGA_KERJA"
  | "PELATIHAN"
  | "PEMBIAYAAN"
  | "PEMASARAN_DIGITAL"
  | "CALON_MITRA";

export type BusinessReportType =
  | "TUTUP"
  | "PINDAH"
  | "TIDAK_AKTIF"
  | "KOREKSI_DATA"
  | "DUPLIKAT";

export type BusinessReportStatus =
  | "OPEN"
  | "REVIEWED"
  | "RESOLVED"
  | "DISMISSED";

export interface UserProfile {
  id: string;
  email: string;
  username?: string | null;
  full_name: string;
  whatsapp_number: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface District {
  id: string;
  code: string;
  name: string;
  center_lat: number;
  center_lng: number;
}

export interface Village {
  id: string;
  district_id: string;
  name: string;
  type: VillageType;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  marker_color: string;
  sort_order: number;
  is_active: boolean;
  subcategories?: string[];
  description?: string | null;
}

export interface BusinessPhoto {
  id: string;
  business_id: string;
  storage_path: string;
  public_url: string;
  sort_order: 1 | 2 | 3;
  file_size_bytes: number;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  created_at: string;
}

export interface PublicBusinessMapItem {
  id: string;
  name: string;
  category: Pick<Category, "id" | "name" | "slug" | "icon_name" | "marker_color">;
  district: Pick<District, "id" | "name">;
  village: Pick<Village, "id" | "name" | "type">;
  latitude: number;
  longitude: number;
  nu_affiliation: NuAffiliation;
  primary_photo_url: string | null;
  short_description: string;
  subcategory?: string | null;
  business_scale?: BusinessScale | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  institution_name?: string | null;
  partnership_needs?: PartnershipNeed[];
  partnership_note?: string | null;
  legal_statuses?: LegalStatus[];
  is_simulation?: boolean;
}

export interface PublicBusinessDetail {
  id: string;
  owner_id: string;
  name: string;
  owner_name: string;
  address_street: string;
  regency: string;
  latitude: number;
  longitude: number;
  whatsapp_number: string;
  description: string;
  nu_affiliation: NuAffiliation;
  operational_hours: string | null;
  price_range: string | null;
  social_media_links: Record<string, string>;
  google_maps_url: string | null;
  served_events: ServedEvent[];
  status: BusinessStatus;
  verified_at: string | null;
  category: Category;
  district: District;
  village: Village;
  photos: BusinessPhoto[];
  subcategory?: string | null;
  established_year?: number | null;
  business_scale?: BusinessScale | null;
  scale_basis?: string | null;
  institutional_affiliation?: InstitutionalAffiliation | null;
  manager_role?: ManagerRole | null;
  institution_name?: string | null;
  products_summary?: string | null;
  production_capacity?: string | null;
  target_market?: TargetMarket | null;
  employee_count_range?: EmployeeCountRange | null;
  legal_statuses?: LegalStatus[];
  partnership_needs?: PartnershipNeed[];
  partnership_note?: string | null;
  show_whatsapp_public?: boolean;
  show_employee_public?: boolean;
  is_simulation?: boolean;
  last_data_confirmed_at?: string | null;
  source?: BusinessSource;
  external_id?: string | null;
  last_synced_at?: string | null;
  needs_map_pin?: boolean;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link_url: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}
