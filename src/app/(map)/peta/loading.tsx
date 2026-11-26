import { MapShellSkeleton } from "@/components/ui/skeleton";

export default function MapLoading() {
  return (
    <div className="mx-auto max-w-7xl px-3 pt-3 pb-6 sm:px-6 sm:pt-5">
      <MapShellSkeleton />
    </div>
  );
}
