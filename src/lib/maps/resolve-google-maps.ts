import { isPointInsideSidoarjoPolygon } from "@/lib/maps/sidoarjo-boundary";
import {
  SIDOARJO_LAT_MAX,
  SIDOARJO_LAT_MIN,
  SIDOARJO_LNG_MAX,
  SIDOARJO_LNG_MIN,
} from "@/lib/validations/business";

export const ALLOWED_MAPS_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "maps.google.co.id",
  "www.google.co.id",
]);

const MAX_REDIRECT_HOPS = 5;
const FETCH_TIMEOUT_MS = 5000;

export function isInsideSidoarjoBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= SIDOARJO_LAT_MIN &&
    lat <= SIDOARJO_LAT_MAX &&
    lng >= SIDOARJO_LNG_MIN &&
    lng <= SIDOARJO_LNG_MAX &&
    isPointInsideSidoarjoPolygon(lat, lng)
  );
}

export function isAllowedMapsUrl(rawUrl: string): {
  ok: boolean;
  url?: URL;
  reason?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "Format tautan Google Maps tidak valid." };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      reason: "Tautan Google Maps wajib menggunakan protokol aman HTTPS.",
    };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Tautan tidak boleh mengandung kredensial." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_MAPS_HOSTS.has(hostname)) {
    return {
      ok: false,
      reason:
        "Domain tautan tidak diizinkan. Gunakan tautan resmi Google Maps (maps.app.goo.gl atau google.com/maps).",
    };
  }

  if (hostname === "goo.gl" && !parsed.pathname.startsWith("/maps")) {
    return {
      ok: false,
      reason: "Tautan goo.gl harus mengarah ke Google Maps (/maps).",
    };
  }

  return { ok: true, url: parsed };
}

export function extractCoordinatesFromMapsUrl(
  urlStr: string
): { lat: number; lng: number } | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(urlStr);
    } catch {
      return urlStr;
    }
  })();

  // 1. Prioritas tertinggi: pin tempat presisi !3d<lat>!4d<lng>
  const preciseMatch = decoded.match(
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/
  );
  if (preciseMatch) {
    const lat = Number(preciseMatch[1]);
    const lng = Number(preciseMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  // 2. Pola kamera peta /@<lat>,<lng>
  const atMatch = decoded.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  // 3. Parameter query ?q=lat,lng atau ?ll=lat,lng atau ?center=lat,lng
  const queryMatch = decoded.match(
    /[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/
  );
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  // 4. Pola path /search/lat,lng atau /place/lat,lng
  const pathMatch = decoded.match(
    /\/(?:place|search)\/(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/
  );
  if (pathMatch) {
    const lat = Number(pathMatch[1]);
    const lng = Number(pathMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

export type MapsResolveResult =
  | {
      ok: true;
      latitude: number;
      longitude: number;
      resolvedUrl: string;
    }
  | {
      ok: false;
      code: "MAPS_RESOLVE_FAILED" | "OUT_OF_SIDOARJO_BOUNDS";
      message: string;
    };

export async function resolveGoogleMapsUrl(
  rawUrl: string
): Promise<MapsResolveResult> {
  const initialCheck = isAllowedMapsUrl(rawUrl);
  if (!initialCheck.ok || !initialCheck.url) {
    return {
      ok: false,
      code: "MAPS_RESOLVE_FAILED",
      message: initialCheck.reason ?? "Tautan Google Maps tidak valid.",
    };
  }

  // Cek apakah URL awal sudah memuat koordinat langsung
  const directCoords = extractCoordinatesFromMapsUrl(initialCheck.url.toString());
  if (directCoords) {
    if (!isInsideSidoarjoBounds(directCoords.lat, directCoords.lng)) {
      return {
        ok: false,
        code: "OUT_OF_SIDOARJO_BOUNDS",
        message:
          "Koordinat berada di luar wilayah Kabupaten Sidoarjo. Pastikan titik lokasi usaha berada di Sidoarjo.",
      };
    }
    return {
      ok: true,
      latitude: Number(directCoords.lat.toFixed(7)),
      longitude: Number(directCoords.lng.toFixed(7)),
      resolvedUrl: initialCheck.url.toString(),
    };
  }

  let currentUrl = initialCheck.url.toString();

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    const hopCheck = isAllowedMapsUrl(currentUrl);
    if (!hopCheck.ok) {
      return {
        ok: false,
        code: "MAPS_RESOLVE_FAILED",
        message: hopCheck.reason ?? "Tujuan pengalihan tautan tidak diizinkan.",
      };
    }

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          "User-Agent": "PetaUsahaNUSidoarjo/1.0 (MapsResolver)",
        },
      });
    } catch {
      return {
        ok: false,
        code: "MAPS_RESOLVE_FAILED",
        message:
          "Gagal mengakses tautan Google Maps. Silakan tentukan titik lokasi secara manual di peta mini.",
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) break;

      const nextUrl = new URL(location, currentUrl).toString();
      const nextCheck = isAllowedMapsUrl(nextUrl);
      if (!nextCheck.ok) {
        return {
          ok: false,
          code: "MAPS_RESOLVE_FAILED",
          message:
            nextCheck.reason ?? "Tautan dialihkan ke domain di luar Google Maps.",
        };
      }

      const coordsFromRedirect = extractCoordinatesFromMapsUrl(nextUrl);
      if (coordsFromRedirect) {
        if (
          !isInsideSidoarjoBounds(coordsFromRedirect.lat, coordsFromRedirect.lng)
        ) {
          return {
            ok: false,
            code: "OUT_OF_SIDOARJO_BOUNDS",
            message:
              "Koordinat dari tautan tersebut berada di luar wilayah Kabupaten Sidoarjo.",
          };
        }
        return {
          ok: true,
          latitude: Number(coordsFromRedirect.lat.toFixed(7)),
          longitude: Number(coordsFromRedirect.lng.toFixed(7)),
          resolvedUrl: nextUrl,
        };
      }

      currentUrl = nextUrl;
      continue;
    }

    // Jika HTTP 200 tanpa redirect lagi, periksa URL atau body meta canonical
    const coordsFromCurrent = extractCoordinatesFromMapsUrl(currentUrl);
    if (coordsFromCurrent) {
      if (!isInsideSidoarjoBounds(coordsFromCurrent.lat, coordsFromCurrent.lng)) {
        return {
          ok: false,
          code: "OUT_OF_SIDOARJO_BOUNDS",
          message:
            "Koordinat berada di luar wilayah Kabupaten Sidoarjo.",
        };
      }
      return {
        ok: true,
        latitude: Number(coordsFromCurrent.lat.toFixed(7)),
        longitude: Number(coordsFromCurrent.lng.toFixed(7)),
        resolvedUrl: currentUrl,
      };
    }

    try {
      const html = await response.text();
      const metaMatch = html.match(
        /https:\/\/www\.google\.com\/maps[^"'<\s]+/
      );
      if (metaMatch) {
        const coordsFromBody = extractCoordinatesFromMapsUrl(metaMatch[0]);
        if (coordsFromBody) {
          if (!isInsideSidoarjoBounds(coordsFromBody.lat, coordsFromBody.lng)) {
            return {
              ok: false,
              code: "OUT_OF_SIDOARJO_BOUNDS",
              message:
                "Koordinat berada di luar wilayah Kabupaten Sidoarjo.",
            };
          }
          return {
            ok: true,
            latitude: Number(coordsFromBody.lat.toFixed(7)),
            longitude: Number(coordsFromBody.lng.toFixed(7)),
            resolvedUrl: metaMatch[0],
          };
        }
      }
    } catch {
      // Abaikan kegagalan baca body dan jatuh ke fallback error
    }

    break;
  }

  return {
    ok: false,
    code: "MAPS_RESOLVE_FAILED",
    message:
      "Koordinat tidak dapat diekstrak dari tautan tersebut. Silakan gunakan pin peta interaktif di bawah.",
  };
}
