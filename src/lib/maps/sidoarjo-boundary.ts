export const SIDOARJO_BOUNDARY_LATLNG: [number, number][] = [
  [-7.447, 112.4567],
  [-7.4453, 112.4686],
  [-7.4599, 112.4886],
  [-7.4783, 112.5704],
  [-7.4927, 112.5826],
  [-7.5007, 112.6031],
  [-7.5327, 112.6308],
  [-7.5375, 112.6501],
  [-7.5441, 112.6487],
  [-7.558, 112.6658],
  [-7.5581, 112.6724],
  [-7.5481, 112.682],
  [-7.5449, 112.7062],
  [-7.5574, 112.7119],
  [-7.5692, 112.7243],
  [-7.5753, 112.7534],
  [-7.5742, 112.7675],
  [-7.5697, 112.7712],
  [-7.5718, 112.7763],
  [-7.5628, 112.7847],
  [-7.5644, 112.7907],
  [-7.5583, 112.7985],
  [-7.562, 112.8014],
  [-7.555, 112.8065],
  [-7.5589, 112.8165],
  [-7.5524, 112.832],
  [-7.5543, 112.8358],
  [-7.5684, 112.8375],
  [-7.5775, 112.8456],
  [-7.5717, 112.8698],
  [-7.564, 112.8689],
  [-7.5621, 112.88],
  [-7.5496, 112.8682],
  [-7.5418, 112.8678],
  [-7.5383, 112.8727],
  [-7.5337, 112.8701],
  [-7.4929, 112.8223],
  [-7.4808, 112.8188],
  [-7.4777, 112.8139],
  [-7.4733, 112.8253],
  [-7.485, 112.8353],
  [-7.4813, 112.8416],
  [-7.4047, 112.8336],
  [-7.396, 112.837],
  [-7.3833, 112.8344],
  [-7.3304, 112.84],
  [-7.3346, 112.8328],
  [-7.344, 112.8279],
  [-7.3464, 112.8126],
  [-7.3454, 112.7828],
  [-7.3401, 112.7771],
  [-7.3419, 112.768],
  [-7.3383, 112.7665],
  [-7.3367, 112.7552],
  [-7.3422, 112.7532],
  [-7.3408, 112.743],
  [-7.3451, 112.742],
  [-7.3483, 112.7258],
  [-7.3362, 112.7047],
  [-7.3504, 112.6784],
  [-7.3516, 112.6624],
  [-7.3622, 112.6534],
  [-7.3608, 112.6427],
  [-7.3678, 112.6302],
  [-7.3664, 112.6182],
  [-7.3722, 112.5968],
  [-7.3701, 112.5889],
  [-7.3834, 112.5836],
  [-7.392, 112.5718],
  [-7.3879, 112.5678],
  [-7.3979, 112.5663],
  [-7.4047, 112.544],
  [-7.4008, 112.5339],
  [-7.4037, 112.5292],
  [-7.3972, 112.5251],
  [-7.4067, 112.507],
  [-7.4092, 112.4851],
  [-7.417, 112.4835],
  [-7.4242, 112.4739],
  [-7.4291, 112.4735],
  [-7.4321, 112.4622],
  [-7.447, 112.4567],
];

export const SIDOARJO_SVG_BOUNDS = {
  minLat: -7.586,
  maxLat: -7.322,
  minLng: 112.448,
  maxLng: 112.892,
};

export function projectSidoarjoLatLng(
  lat: number,
  lng: number,
  width = 460,
  height = 276,
  padding = 18
): { x: number; y: number } {
  const { minLat, maxLat, minLng, maxLng } = SIDOARJO_SVG_BOUNDS;
  const x = padding + ((lng - minLng) / (maxLng - minLng)) * (width - padding * 2);
  const y = padding + ((maxLat - lat) / (maxLat - minLat)) * (height - padding * 2);
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  };
}

export function getSidoarjoSvgPath(
  width = 460,
  height = 276,
  padding = 18
): string {
  if (SIDOARJO_BOUNDARY_LATLNG.length === 0) return "";
  const commands = SIDOARJO_BOUNDARY_LATLNG.map(([lat, lng], index) => {
    const { x, y } = projectSidoarjoLatLng(lat, lng, width, height, padding);
    return `${index === 0 ? "M" : "L"}${x} ${y}`;
  });
  return `${commands.join(" ")} Z`;
}

/** Batas pandang & geser peta agar tetap berpusat di Kab. Sidoarjo namun nyaman digeser di layar kecil */
export const SIDOARJO_MAP_BOUNDS: [[number, number], [number, number]] = [
  [-7.66, 112.38],
  [-7.26, 112.96],
];

/** Cincin luar dunia untuk masker redup area di luar Kabupaten Sidoarjo pada Leaflet */
export const WORLD_MASK_OUTER_RING: [number, number][] = [
  [-90, -180],
  [-90, 180],
  [90, 180],
  [90, -180],
];

function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Memastikan titik koordinat benar-benar berada di dalam poligon wilayah
 * Kabupaten Sidoarjo (dengan toleransi tipis tepi sungai/desa perbatasan).
 * Menolak Surabaya, Gresik, Mojokerto, Pasuruan, maupun perairan Selat Madura.
 */
export function isPointInsideSidoarjoPolygon(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;

  // Tolak cepat di luar kotak batas ketat Kabupaten Sidoarjo
  if (lat < -7.595 || lat > -7.315 || lng < 112.445 || lng > 112.895) {
    return false;
  }

  let inside = false;
  const poly = SIDOARJO_BOUNDARY_LATLNG;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    const intersects =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }

  if (inside) return true;

  // Toleransi ~850m untuk desa perbatasan yang persis di tepi garis poligon sederhana
  const BORDER_TOLERANCE_DEG = 0.008;
  for (let i = 0; i < poly.length - 1; i++) {
    const d = pointToSegmentDistance(
      lat,
      lng,
      poly[i][0],
      poly[i][1],
      poly[i + 1][0],
      poly[i + 1][1]
    );
    if (d <= BORDER_TOLERANCE_DEG) {
      return true;
    }
  }

  return false;
}
