"use client";

import "leaflet/dist/leaflet.css";
import * as React from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { createLucideMapPinIcon } from "@/lib/maps/category-pin-icon";

interface DetailMiniMapProps {
  latitude: number;
  longitude: number;
  markerColor: string;
  iconName?: string;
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
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={icon} />
      </MapContainer>
    </div>
  );
}
