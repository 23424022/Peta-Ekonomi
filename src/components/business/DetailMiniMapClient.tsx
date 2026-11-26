"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const DynamicDetailMiniMap = dynamic(
  () =>
    import("@/components/business/DetailMiniMap").then(
      (mod) => mod.DetailMiniMap
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-52 w-full rounded-2xl" />,
  }
);

export function DetailMiniMapClient({
  latitude,
  longitude,
  markerColor,
  iconName,
}: {
  latitude: number;
  longitude: number;
  markerColor: string;
  iconName?: string;
}) {
  return (
    <DynamicDetailMiniMap
      latitude={latitude}
      longitude={longitude}
      markerColor={markerColor}
      iconName={iconName}
    />
  );
}
