export interface MapTileLayerConfig {
  url: string;
  attribution: string;
  maxZoom: number;
}

/**
 * Mengembalikan konfigurasi layer peta Leaflet.
 * Layer OpenStreetMap `&layers=C` adalah OpenCycleMap (Thunderforest). Jika
 * `NEXT_PUBLIC_THUNDERFOREST_API_KEY` diisi, dipakai OpenCycleMap resmi;
 * jika belum diisi, dipakai CyclOSM (gaya peta Cycle Map gratis tanpa watermark).
 */
export function getMapTileLayerConfig(): MapTileLayerConfig {
  const customUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  if (customUrl) {
    return {
      url: customUrl,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    };
  }

  const thunderforestKey =
    process.env.NEXT_PUBLIC_THUNDERFOREST_API_KEY?.trim();
  if (thunderforestKey) {
    return {
      url: `https://{s}.tile.thunderforest.com/cycle/{z}/{x}/{y}.png?apikey=${encodeURIComponent(
        thunderforestKey
      )}`,
      attribution:
        '&copy; <a href="https://www.thunderforest.com/">Thunderforest</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 20,
    };
  }

  return {
    url: "https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &amp; <a href="https://www.cyclosm.org">CyclOSM</a>',
    maxZoom: 20,
  };
}
