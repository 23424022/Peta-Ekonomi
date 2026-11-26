"use client";

import dynamic from "next/dynamic";
import type { LocationPinPickerProps } from "@/components/owner/LocationPinPicker";

const DynamicLocationPinPicker = dynamic(
  () =>
    import("@/components/owner/LocationPinPicker").then(
      (mod) => mod.LocationPinPicker
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white/60 text-xs text-[var(--color-ink-muted)] sm:h-72">
        Memuat peta penentu titik lokasi...
      </div>
    ),
  }
);

export function LocationPinPickerClient(props: LocationPinPickerProps) {
  return <DynamicLocationPinPicker {...props} />;
}
