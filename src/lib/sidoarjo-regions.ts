export interface SidoarjoDistrictSeed {
  code: string;
  name: string;
  centerLat: number;
  centerLng: number;
  villageCount: number;
}

export interface SidoarjoCategorySeed {
  slug: string;
  name: string;
  shortDesc: string;
  iconName: string;
  color: string;
}

export const SIDOARJO_CENTER: [number, number] = [-7.4478, 112.7183];

export const SIDOARJO_BOUNDS: [[number, number], [number, number]] = [
  [-7.585, 112.45],
  [-7.325, 112.885],
];

export const SIDOARJO_DISTRICTS: SidoarjoDistrictSeed[] = [
  { code: "35.15.01", name: "Tarik", centerLat: -7.4567, centerLng: 112.5172, villageCount: 20 },
  { code: "35.15.02", name: "Prambon", centerLat: -7.4728, centerLng: 112.5625, villageCount: 20 },
  { code: "35.15.03", name: "Krembung", centerLat: -7.515, centerLng: 112.6175, villageCount: 19 },
  { code: "35.15.04", name: "Porong", centerLat: -7.5414, centerLng: 112.6956, villageCount: 15 },
  { code: "35.15.05", name: "Jabon", centerLat: -7.5517, centerLng: 112.7575, villageCount: 13 },
  { code: "35.15.06", name: "Tanggulangin", centerLat: -7.5036, centerLng: 112.7042, villageCount: 18 },
  { code: "35.15.07", name: "Candi", centerLat: -7.4797, centerLng: 112.7117, villageCount: 24 },
  { code: "35.15.08", name: "Sidoarjo", centerLat: -7.4478, centerLng: 112.7183, villageCount: 24 },
  { code: "35.15.09", name: "Tulangan", centerLat: -7.4767, centerLng: 112.6461, villageCount: 22 },
  { code: "35.15.10", name: "Wonoayu", centerLat: -7.4369, centerLng: 112.6258, villageCount: 23 },
  { code: "35.15.11", name: "Krian", centerLat: -7.4086, centerLng: 112.5786, villageCount: 22 },
  { code: "35.15.12", name: "Balongbendo", centerLat: -7.4158, centerLng: 112.5214, villageCount: 20 },
  { code: "35.15.13", name: "Taman", centerLat: -7.3592, centerLng: 112.6939, villageCount: 24 },
  { code: "35.15.14", name: "Sukodono", centerLat: -7.3944, centerLng: 112.6714, villageCount: 19 },
  { code: "35.15.15", name: "Buduran", centerLat: -7.4192, centerLng: 112.7244, villageCount: 15 },
  { code: "35.15.16", name: "Gedangan", centerLat: -7.3867, centerLng: 112.7267, villageCount: 15 },
  { code: "35.15.17", name: "Sedati", centerLat: -7.3917, centerLng: 112.7833, villageCount: 16 },
  { code: "35.15.18", name: "Waru", centerLat: -7.3589, centerLng: 112.7422, villageCount: 17 },
];

export const SIDOARJO_CATEGORIES: SidoarjoCategorySeed[] = [
  {
    slug: "kuliner-minuman",
    name: "Kuliner & Minuman",
    shortDesc: "Warung makan, jajanan, & minuman",
    iconName: "utensils",
    color: "#1F6E55",
  },
  {
    slug: "katering-acara",
    name: "Katering & Acara NU",
    shortDesc: "Nasi kotak pengajian, haul, & hajatan",
    iconName: "chef-hat",
    color: "#2E7D5B",
  },
  {
    slug: "busana-konveksi",
    name: "Busana Muslim & Konveksi",
    shortDesc: "Sarung, baju koko, & seragam banom",
    iconName: "shirt",
    color: "#0F766E",
  },
  {
    slug: "kelontong-sembako",
    name: "Kelontong & Sembako",
    shortDesc: "Kebutuhan pokok & grosir warga",
    iconName: "shopping-basket",
    color: "#3B7A57",
  },
  {
    slug: "percetakan-kreatif",
    name: "Percetakan & Kreatif",
    shortDesc: "Cetak undangan, spanduk, & desain",
    iconName: "printer",
    color: "#2563EB",
  },
  {
    slug: "bengkel-otomotif",
    name: "Bengkel & Otomotif",
    shortDesc: "Servis motor, mobil, & suku cadang",
    iconName: "wrench",
    color: "#B45309",
  },
  {
    slug: "pendidikan-pelatihan",
    name: "Pendidikan & Pelatihan",
    shortDesc: "Kampus NU, sekolah Ma'arif, & pesantren",
    iconName: "graduation-cap",
    color: "#4338CA",
  },
  {
    slug: "kesehatan-herbal",
    name: "Kesehatan & Herbal",
    shortDesc: "Rumah sakit NU, klinik, & herbal",
    iconName: "heart-pulse",
    color: "#059669",
  },
  {
    slug: "bangunan-properti",
    name: "Jasa Bangunan & Properti",
    shortDesc: "Kontraktor, renovasi, & material",
    iconName: "hammer",
    color: "#7C2D12",
  },
  {
    slug: "pertanian-perikanan",
    name: "Tambak & Olahan",
    shortDesc: "Bandeng, udang, & olahan UMKM",
    iconName: "sprout",
    color: "#15803D",
  },
  {
    slug: "lembaga-koperasi-nu",
    name: "Lembaga, Koperasi & BMT NU",
    shortDesc: "PCNU, MWC NU, BMT, & koperasi warga",
    iconName: "landmark",
    color: "#1F6E55",
  },
];
