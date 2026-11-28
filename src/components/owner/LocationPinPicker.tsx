"use client";

import "leaflet/dist/leaflet.css";
import * as React from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polygon,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import {
  SIDOARJO_BOUNDARY_LATLNG,
  SIDOARJO_MAP_BOUNDS,
  WORLD_MASK_OUTER_RING,
  isPointInsideSidoarjoPolygon,
} from "@/lib/maps/sidoarjo-boundary";
import { createLucideMapPinIcon } from "@/lib/maps/category-pin-icon";
import { SIDOARJO_CENTER } from "@/lib/sidoarjo-regions";

export interface LocationPinPickerProps {
  latitude: number | null;
  longitude: number | null;
  focusCenter?: [number, number] | null;
  iconName?: string | null;
  markerColor?: string | null;
  onChange: (lat: number, lng: number) => void;
  onOutOfBounds?: () => void;
}

function MapInteraction({
  latitude,
  longitude,
  focusCenter,
  iconName,
  markerColor,
  onChange,
  onOutOfBounds,
}: LocationPinPickerProps) {
  const pinIcon = React.useMemo(
    () =>
      createLucideMapPinIcon({
        iconName: iconName ?? "store",
        color: markerColor ?? "#1F6E55",
        active: true,
      }),
    [iconName, markerColor]
  );

  const map = useMapEvents({
    click(e) {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (!isPointInsideSidoarjoPolygon(lat, lng)) {
        onOutOfBounds?.();
        return;
      }
      onChange(lat, lng);
    },
  });

  React.useEffect(() => {
    map.invalidateSize();
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    const container = map.getContainer();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [map]);

  React.useEffect(() => {
    if (
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), 15), {
        animate: true,
      });
      return;
    }

    if (
      focusCenter &&
      Number.isFinite(focusCenter[0]) &&
      Number.isFinite(focusCenter[1])
    ) {
      map.setView(focusCenter, 13, { animate: true });
    }
  }, [latitude, longitude, focusCenter, map]);

  if (
    latitude === null ||
    longitude === null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  return (
    <Marker
      position={[latitude, longitude]}
      icon={pinIcon}
      draggable
      eventHandlers={{
        dragend(e) {
          const marker = e.target as L.Marker;
          const pos = marker.getLatLng();
          const lat = Number(pos.lat.toFixed(6));
          const lng = Number(pos.lng.toFixed(6));
          if (!isPointInsideSidoarjoPolygon(lat, lng)) {
            marker.setLatLng([latitude, longitude]);
            onOutOfBounds?.();
            return;
          }
          onChange(lat, lng);
        },
      }}
    />
  );
}

export function LocationPinPicker({
  latitude,
  longitude,
  focusCenter = null,
  iconName,
  markerColor,
  onChange,
  onOutOfBounds,
}: LocationPinPickerProps) {
  const center: [number, number] =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
      ? [latitude, longitude]
      : focusCenter &&
        Number.isFinite(focusCenter[0]) &&
        Number.isFinite(focusCenter[1])
      ? focusCenter
      : SIDOARJO_CENTER;

  return (
    <div className="isolate relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200/80 sm:h-72">
      <MapContainer
        center={center}
        zoom={latitude !== null ? 15 : focusCenter ? 13 : 12}
        minZoom={11}
        maxZoom={18}
        maxBounds={SIDOARJO_MAP_BOUNDS}
        maxBoundsViscosity={1.0}
        style={{ height: "100%", width: "100%" }}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Polygon
          positions={[WORLD_MASK_OUTER_RING, SIDOARJO_BOUNDARY_LATLNG]}
          pathOptions={{
            stroke: false,
            fillColor: "#0e2d23",
            fillOpacity: 0.16,
          }}
          interactive={false}
        />
        <Polygon
          positions={SIDOARJO_BOUNDARY_LATLNG}
          pathOptions={{
            color: "#1F6E55",
            weight: 2,
            opacity: 0.85,
            fillOpacity: 0,
            dashArray: "6 4",
          }}
          interactive={false}
        />
        <MapInteraction
          latitude={latitude}
          longitude={longitude}
          focusCenter={focusCenter}
          iconName={iconName}
          markerColor={markerColor}
          onChange={onChange}
          onOutOfBounds={onOutOfBounds}
        />
      </MapContainer>
    </div>
  );
}
