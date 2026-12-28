import { isInsideSidoarjoBounds } from "@/lib/maps/resolve-google-maps";

export type GeocodePrecision = "address" | "village";

export type GeocodeAddressResult =
  | {
      ok: true;
      latitude: number;
      longitude: number;
      precision: GeocodePrecision;
      displayName: string;
    }
  | {
      ok: false;
      reason: string;
    };

interface NominatimItem {
  lat?: string;
  lon?: string;
  display_name?: string;
}

const MAX_CACHE_ENTRIES = 100;
const GEOCODE_TIMEOUT_MS = 6000;
const SIDOARJO_VIEWBOX = "112.35,-7.20,112.95,-7.70";
const NOT_FOUND_REASON =
  "Koordinat alamat belum ditemukan otomatis di wilayah Sidoarjo. Silakan klik atau geser pin pada peta.";

const geocodeCache = new Map<string, GeocodeAddressResult>();

function setCache(key: string, value: GeocodeAddressResult) {
  if (geocodeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = geocodeCache.keys().next().value;
    if (oldestKey !== undefined) {
      geocodeCache.delete(oldestKey);
    }
  }
  geocodeCache.set(key, value);
}

function stripNoisyAddressTokens(raw: string): string {
  return raw
    .replace(/\b(rt|rw)\.?\s*\d{1,3}(\s*\/\s*(rt|rw)?\.?\s*\d{1,3})?/gi, " ")
    .replace(/\b(no|nomor)\.?\s*[a-z0-9\-/]+/gi, " ")
    .replace(/\bblok\.?\s*[a-z0-9\-/]+/gi, " ")
    .replace(/[,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanRegionLabel(raw?: string | null): string {
  return (raw ?? "")
    .trim()
    .replace(/^(kec\.|kecamatan|desa|kel\.|kelurahan)\s+/gi, "")
    .trim();
}

async function queryNominatim(
  query: string,
  precision: GeocodePrecision
): Promise<GeocodeAddressResult | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "3");
  url.searchParams.set("countrycodes", "id");
  url.searchParams.set("viewbox", SIDOARJO_VIEWBOX);
  url.searchParams.set("bounded", "1");
  url.searchParams.set("addressdetails", "1");

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      "User-Agent":
        "PetaPerekonomianNUSidoarjo/1.0 (https://peta-ekonomi.vercel.app)",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS),
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as unknown;
  if (!Array.isArray(payload)) {
    return null;
  }

  for (const rawItem of payload) {
    const item = rawItem as NominatimItem;
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!isInsideSidoarjoBounds(lat, lng)) continue;

    return {
      ok: true,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      precision,
      displayName: String(item.display_name ?? query),
    };
  }

  return null;
}

/**
 * Mengonversi alamat teks di Kabupaten Sidoarjo menjadi koordinat (lat, lng)
 * menggunakan OpenStreetMap Nominatim (gratis, tanpa API key) yang dibatasi
 * ketat ke polygon resmi Kabupaten Sidoarjo.
 */
export async function geocodeSidoarjoAddress({
  address,
  village,
  district,
}: {
  address?: string | null;
  village?: string | null;
  district?: string | null;
}): Promise<GeocodeAddressResult> {
  const cleanAddr = (address ?? "").trim();
  const cleanVillage = cleanRegionLabel(village);
  const cleanDistrict = cleanRegionLabel(district);

  const cacheKey = `${cleanAddr.toLowerCase()}|${cleanVillage.toLowerCase()}|${cleanDistrict.toLowerCase()}`;
  const cached = geocodeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const candidates: Array<{ query: string; precision: GeocodePrecision }> = [];
  const seenQueries = new Set<string>();

  const pushCandidate = (query: string, precision: GeocodePrecision) => {
    const normalized = query.replace(/\s+/g, " ").trim();
    const key = normalized.toLowerCase();
    if (!normalized || seenQueries.has(key)) return;
    seenQueries.add(key);
    candidates.push({ query: normalized, precision });
  };

  if (cleanAddr.length >= 4) {
    const parts = [cleanAddr];
    if (cleanVillage) parts.push(cleanVillage);
    if (cleanDistrict) parts.push(cleanDistrict);
    parts.push("Sidoarjo", "Jawa Timur", "Indonesia");
    pushCandidate(parts.join(", "), "address");

    const stripped = stripNoisyAddressTokens(cleanAddr);
    if (stripped.length >= 4 && stripped.toLowerCase() !== cleanAddr.toLowerCase()) {
      const strippedParts = [stripped];
      if (cleanDistrict) strippedParts.push(cleanDistrict);
      strippedParts.push("Sidoarjo", "Jawa Timur", "Indonesia");
      pushCandidate(strippedParts.join(", "), "address");
    }
  }

  if (cleanVillage) {
    const villageParts = [cleanVillage];
    if (cleanDistrict) villageParts.push(cleanDistrict);
    villageParts.push("Sidoarjo", "Jawa Timur", "Indonesia");
    pushCandidate(villageParts.join(", "), "village");
  }

  if (candidates.length === 0) {
    return { ok: false, reason: NOT_FOUND_REASON };
  }

  try {
    for (const candidate of candidates) {
      const found = await queryNominatim(candidate.query, candidate.precision);
      if (found) {
        setCache(cacheKey, found);
        return found;
      }
    }
  } catch {
    return { ok: false, reason: NOT_FOUND_REASON };
  }

  const fallback: GeocodeAddressResult = { ok: false, reason: NOT_FOUND_REASON };
  setCache(cacheKey, fallback);
  return fallback;
}
