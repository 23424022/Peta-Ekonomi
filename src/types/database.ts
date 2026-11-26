export type UserRole = "USER" | "PEMILIK_USAHA" | "ADMIN";

export type BusinessStatus =
  | "PENDING"
  | "APPROVED"
  | "REVISION"
  | "REJECTED"
  | "INACTIVE";

export type NuAffiliation = "WARGA_NU" | "SIMPATISAN_NU" | "MITRA_NON_NU";

export type VillageType = "DESA" | "KELURAHAN";

export type ServedEvent = "Wisuda" | "Pengajian" | "Haul" | "Hajatan";

export interface UserProfile {
  id: string;
  email: string;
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
