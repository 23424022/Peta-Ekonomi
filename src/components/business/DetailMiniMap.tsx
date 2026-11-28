"use client";

import "leaflet/dist/leaflet.css";
import * as React from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { createLucideMapPinIcon } from "@/lib/maps/category-pin-icon";

interface DetailMiniMapProps {
  latitude: number;
  longitude: number;
  markerColor: string;
  iconName?: string;
}

function DetailMapSizeObserver() {
  const map = useMap();

  React.useEffect(() => {
    map.invalidateSize({ animate: false });
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 220);

    const container = map.getContainer();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [map]);

  return null;
}

export function DetailMiniMap({
  latitude,
  longitude,
  markerColor,
  iconName = "store",
}: DetailMiniMapProps) {
  const icon = React.useMemo(
    () =>
      createLucideMapPinIcon({
        iconName,
        color: markerColor,
        active: true,
      }),
    [iconName, markerColor]
  );

  return (
    <div className="isolate h-52 w-full overflow-hidden rounded-2xl border border-white/80">
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
        className="h-full w-full"
      >
        <DetailMapSizeObserver />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={icon} />
      </MapContainer>
    </div>
  );
}
