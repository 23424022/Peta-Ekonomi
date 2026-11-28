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
  focusLat?: number | null;
  focusLng?: number | null;
  iconName?: string | null;
  markerColor?: string | null;
  onChange: (lat: number, lng: number) => void;
  onOutOfBounds?: () => void;
}

function MapInteraction({
  latitude,
  longitude,
  resolvedFocusLat,
  resolvedFocusLng,
  iconName,
  markerColor,
  onChange,
  onOutOfBounds,
}: {
  latitude: number | null;
  longitude: number | null;
  resolvedFocusLat: number | null;
  resolvedFocusLng: number | null;
  iconName?: string | null;
  markerColor?: string | null;
  onChange: (lat: number, lng: number) => void;
  onOutOfBounds?: () => void;
}) {
  const lastInternalPinRef = React.useRef<{ lat: number; lng: number } | null>(
    null
  );
  const lastAppliedViewRef = React.useRef<string>("");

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
      lastInternalPinRef.current = { lat, lng };
      onChange(lat, lng);
    },
  });

  React.useEffect(() => {
    map.invalidateSize({ animate: false });
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 250);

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

  React.useEffect(() => {
    if (
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      const pinKey = `pin:${latitude},${longitude}`;
      if (
        lastInternalPinRef.current &&
        Math.abs(lastInternalPinRef.current.lat - latitude) < 1e-6 &&
        Math.abs(lastInternalPinRef.current.lng - longitude) < 1e-6
      ) {
        lastInternalPinRef.current = null;
        lastAppliedViewRef.current = pinKey;
        return;
      }

      if (lastAppliedViewRef.current !== pinKey) {
        lastAppliedViewRef.current = pinKey;
        map.setView([latitude, longitude], Math.max(map.getZoom(), 15), {
          animate: true,
        });
      }
      return;
    }

    if (
      resolvedFocusLat !== null &&
      resolvedFocusLng !== null &&
      Number.isFinite(resolvedFocusLat) &&
      Number.isFinite(resolvedFocusLng)
    ) {
      const focusKey = `focus:${resolvedFocusLat},${resolvedFocusLng}`;
      if (lastAppliedViewRef.current !== focusKey) {
        lastAppliedViewRef.current = focusKey;
        map.setView([resolvedFocusLat, resolvedFocusLng], 13, { animate: true });
      }
    }
  }, [latitude, longitude, resolvedFocusLat, resolvedFocusLng, map]);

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
          lastInternalPinRef.current = { lat, lng };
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
  focusLat = null,
  focusLng = null,
  iconName,
  markerColor,
  onChange,
  onOutOfBounds,
}: LocationPinPickerProps) {
  const resolvedFocusLat =
    typeof focusLat === "number" && Number.isFinite(focusLat)
      ? focusLat
      : focusCenter && Number.isFinite(focusCenter[0])
      ? focusCenter[0]
      : null;

  const resolvedFocusLng =
    typeof focusLng === "number" && Number.isFinite(focusLng)
      ? focusLng
      : focusCenter && Number.isFinite(focusCenter[1])
      ? focusCenter[1]
      : null;

  const initialCenter = React.useMemo<[number, number]>(() => {
    if (
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      return [latitude, longitude];
    }
    if (resolvedFocusLat !== null && resolvedFocusLng !== null) {
      return [resolvedFocusLat, resolvedFocusLng];
    }
    return SIDOARJO_CENTER;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialZoom = React.useMemo(
    () =>
      latitude !== null && longitude !== null
        ? 15
        : resolvedFocusLat !== null
        ? 13
        : 12,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="isolate relative h-[280px] w-full overflow-hidden rounded-2xl border border-slate-200/80 sm:h-[320px]">
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        minZoom={11}
        maxZoom={18}
        maxBounds={SIDOARJO_MAP_BOUNDS}
        maxBoundsViscosity={1.0}
        style={{ height: "100%", width: "100%", minHeight: "280px" }}
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Polygon
          positions={[WORLD_MASK_OUTER_RING, SIDOARJO_BOUNDARY_LATLNG]}
          pathOptions={{
            stroke: false,
            fillColor: "#e6efe9",
            fillOpacity: 0.94,
            fillRule: "evenodd",
          }}
          interactive={false}
        />
        <Polygon
          positions={SIDOARJO_BOUNDARY_LATLNG}
          pathOptions={{
            color: "#1F6E55",
            weight: 2.4,
            opacity: 0.92,
            fillOpacity: 0,
          }}
          interactive={false}
        />
        <MapInteraction
          latitude={latitude}
          longitude={longitude}
          resolvedFocusLat={resolvedFocusLat}
          resolvedFocusLng={resolvedFocusLng}
          iconName={iconName}
          markerColor={markerColor}
          onChange={onChange}
          onOutOfBounds={onOutOfBounds}
        />
      </MapContainer>
    </div>
  );
}
