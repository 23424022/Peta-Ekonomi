import {
  BookOpen,
  Briefcase,
  Building2,
  ChefHat,
  Coffee,
  Factory,
  Fish,
  GraduationCap,
  Hammer,
  HeartPulse,
  Landmark,
  Laptop,
  Palmtree,
  Printer,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Sprout,
  Store,
  Truck,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  "chef-hat": ChefHat,
  coffee: Coffee,
  shirt: Shirt,
  "shopping-basket": ShoppingBasket,
  "shopping-bag": ShoppingBag,
  printer: Printer,
  wrench: Wrench,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  hammer: Hammer,
  sprout: Sprout,
  landmark: Landmark,
  "book-open": BookOpen,
  briefcase: Briefcase,
  laptop: Laptop,
  fish: Fish,
  factory: Factory,
  truck: Truck,
  palmtree: Palmtree,
  "building-2": Building2,
  store: Store,
};

export const CATEGORY_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "utensils", label: "Kuliner / Resto" },
  { value: "chef-hat", label: "Katering / Dapur" },
  { value: "coffee", label: "Kopi / Minuman" },
  { value: "shirt", label: "Busana / Konveksi" },
  { value: "shopping-basket", label: "Kelontong / Mart" },
  { value: "shopping-bag", label: "Ritel / Belanja" },
  { value: "printer", label: "Percetakan / Desain" },
  { value: "wrench", label: "Bengkel / Servis" },
  { value: "graduation-cap", label: "Pendidikan / Kampus" },
  { value: "heart-pulse", label: "Kesehatan / RS" },
  { value: "hammer", label: "Bangunan / Properti" },
  { value: "sprout", label: "Pertanian / Ternak" },
  { value: "fish", label: "Perikanan / Tambak" },
  { value: "factory", label: "Industri / Manufaktur" },
  { value: "truck", label: "Transportasi / Logistik" },
  { value: "palmtree", label: "Pariwisata / Hospitality" },
  { value: "landmark", label: "Lembaga / BMT NU" },
  { value: "building-2", label: "Pesantren / Kantor" },
  { value: "book-open", label: "Kitab / Pustaka" },
  { value: "briefcase", label: "Jasa Profesional" },
  { value: "laptop", label: "Digital / IT" },
  { value: "store", label: "Toko Umum" },
];

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICON_MAP[name] ?? Store;
  return <Icon className={className} aria-hidden="true" />;
}
