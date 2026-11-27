"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import * as React from "react";
import L from "leaflet";
import "leaflet.markercluster";
import {
  MapContainer,
  Polygon,
  TileLayer,
  useMap,
  ZoomControl,
} from "react-leaflet";
import { SIDOARJO_BOUNDARY_LATLNG } from "@/lib/maps/sidoarjo-boundary";
import { SIDOARJO_CENTER } from "@/lib/sidoarjo-regions";
import { createLucideMapPinIcon } from "@/lib/maps/category-pin-icon";
import { NU_AFFILIATION_LABELS } from "@/lib/utils";
import type { PublicBusinessMapItem } from "@/types/database";

export interface MapFocusTarget {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
}

export interface MapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

interface SidoarjoLeafletMapProps {
  businesses: PublicBusinessMapItem[];
  selectedBusinessId?: string | null;
  focusTarget: MapFocusTarget;
  onSelectBusiness: (business: PublicBusinessMapItem) => void;
  onBoundsChange: (bounds: MapBounds) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function MapFlyController({ focusTarget }: { focusTarget: MapFocusTarget }) {
  const map = useMap();
  const isFirstRender = React.useRef(true);

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (focusTarget.zoom === 11 && focusTarget.lat === SIDOARJO_CENTER[0]) {
        return;
      }
    }
    map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom, {
      duration: 0.7,
    });
  }, [map, focusTarget]);

  return null;
}

function MapBoundsWatcher({
  onBoundsChange,
}: {
  onBoundsChange: (bounds: MapBounds) => void;
}) {
  const map = useMap();
  const callbackRef = React.useRef(onBoundsChange);
  callbackRef.current = onBoundsChange;

  React.useEffect(() => {
    const emitBounds = () => {
      const b = map.getBounds();
      callbackRef.current({
        minLat: b.getSouth(),
        maxLat: b.getNorth(),
        minLng: b.getWest(),
        maxLng: b.getEast(),
      });
    };

    emitBounds();
    map.on("moveend", emitBounds);
    map.on("zoomend", emitBounds);
    return () => {
      map.off("moveend", emitBounds);
      map.off("zoomend", emitBounds);
    };
  }, [map]);

  return null;
}

function ClusteredBusinessMarkers({
  businesses,
  selectedBusinessId,
  onSelectBusiness,
}: {
  businesses: PublicBusinessMapItem[];
  selectedBusinessId?: string | null;
  onSelectBusiness: (business: PublicBusinessMapItem) => void;
}) {
  const map = useMap();
  const onSelectRef = React.useRef(onSelectBusiness);
  onSelectRef.current = onSelectBusiness;
  const clusterGroupRef = React.useRef<L.MarkerClusterGroup | null>(null);
  const markerMapRef = React.useRef<Map<string, L.Marker>>(new Map());

  React.useEffect(() => {
    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="sidoarjo-cluster-badge">${count}</div>`,
          className: "sidoarjo-cluster-wrapper",
          iconSize: L.point(40, 40),
        });
      },
    });

    const markerMap = new Map<string, L.Marker>();

    for (const biz of businesses) {
      const active = selectedBusinessId === biz.id;
      const marker = L.marker([biz.latitude, biz.longitude], {
        icon: createLucideMapPinIcon({
          iconName: biz.category.icon_name,
          color: biz.category.marker_color,
          active,
        }),
      });

      const photoHtml = biz.primary_photo_url
        ? `<img src="${escapeHtml(biz.primary_photo_url)}" alt="${escapeHtml(
            biz.name
          )}" style="display:block;width:100%;height:88px;object-fit:cover;border-radius:10px;margin-bottom:8px;background:#edf6f2;" />`
        : "";

      const routeHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${biz.latitude},${biz.longitude}`
      )}`;

      const popupHtml = `
        <div style="min-width:215px;max-width:248px;padding:3px 2px;font-family:inherit;">
          ${photoHtml}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            <span style="font-size:10px;font-weight:700;color:#1F6E55;background:#EDF6F2;padding:2px 8px;border-radius:999px;">
              ${escapeHtml(biz.category.name)}
            </span>
            <span style="font-size:10px;font-weight:600;color:#475569;">
              ${escapeHtml(NU_AFFILIATION_LABELS[biz.nu_affiliation])}
            </span>
          </div>
          <p style="margin:0 0 3px;font-size:13px;font-weight:700;color:#1E293B;line-height:1.3;">
            ${escapeHtml(biz.name)}
          </p>
          <p style="margin:0 0 9px;font-size:11px;color:#475569;">
            ${escapeHtml(biz.village.name)}, Kec. ${escapeHtml(biz.district.name)}
          </p>
          <div style="display:grid;grid-template-columns:1fr auto;gap:6px;">
            <a href="/usaha/${encodeURIComponent(biz.id)}"
               style="display:flex;align-items:center;justify-content:center;background:#1F6E55;color:#FFFFFF;text-decoration:none;font-size:11px;font-weight:700;padding:7px 10px;border-radius:10px;">
              Lihat Detail
            </a>
            <a href="${routeHref}" target="_blank" rel="noopener noreferrer"
               style="display:flex;align-items:center;justify-content:center;background:#EDF6F2;color:#1F6E55;border:1px solid rgba(31,110,85,0.25);text-decoration:none;font-size:11px;font-weight:700;padding:7px 10px;border-radius:10px;">
              Rute
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on("click", () => {
        onSelectRef.current(biz);
      });

      markerMap.set(biz.id, marker);
      clusterGroup.addLayer(marker);
    }

    clusterGroupRef.current = clusterGroup;
    markerMapRef.current = markerMap;
    map.addLayer(clusterGroup);

    let openTimer: number | undefined;
    if (selectedBusinessId) {
      const targetMarker = markerMap.get(selectedBusinessId);
      if (targetMarker) {
        openTimer = window.setTimeout(() => {
          clusterGroup.zoomToShowLayer(targetMarker, () => {
            targetMarker.openPopup();
          });
        }, 120);
      }
    }

    return () => {
      if (openTimer) window.clearTimeout(openTimer);
      map.removeLayer(clusterGroup);
      clusterGroupRef.current = null;
      markerMapRef.current = new Map();
    };
  }, [map, businesses, selectedBusinessId]);

  return null;
}

export function SidoarjoLeafletMap({
  businesses,
  selectedBusinessId,
  focusTarget,
  onSelectBusiness,
  onBoundsChange,
}: SidoarjoLeafletMapProps) {
  return (
    <div className="sidoarjo-public-map isolate relative h-full w-full">
      <MapContainer
        center={[focusTarget.lat, focusTarget.lng]}
        zoom={focusTarget.zoom}
        minZoom={10}
        maxZoom={18}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polygon
          positions={SIDOARJO_BOUNDARY_LATLNG}
          pathOptions={{
            color: "#1F6E55",
            weight: 2.2,
            opacity: 0.78,
            fillColor: "#4A8B71",
            fillOpacity: 0.08,
            dashArray: "6 4",
          }}
        />

        <ZoomControl position="topright" />
        <MapFlyController focusTarget={focusTarget} />
        <MapBoundsWatcher onBoundsChange={onBoundsChange} />
        <ClusteredBusinessMarkers
          businesses={businesses}
          selectedBusinessId={selectedBusinessId}
          onSelectBusiness={onSelectBusiness}
        />
      </MapContainer>
    </div>
  );
}
