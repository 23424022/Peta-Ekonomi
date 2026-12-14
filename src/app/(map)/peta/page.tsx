import * as React from "react";
import { InteractiveMapClient } from "@/components/map/InteractiveMapClient";
import { MapShellSkeleton } from "@/components/ui/skeleton";
import { getPublicMapBootstrapData } from "@/lib/data/public-businesses";

export const dynamic = "force-dynamic";

export default async function PetaPage() {
  const bootstrap = await getPublicMapBootstrapData();

  return (
    <React.Suspense fallback={<MapShellSkeleton />}>
      <InteractiveMapClient
        districts={bootstrap.districts}
        categories={bootstrap.categories}
        initialBusinesses={bootstrap.initialBusinesses}
        isPrototypeMode={bootstrap.isPrototypeMode}
        hasSimulationData={bootstrap.hasSimulationData}
        simulationCount={bootstrap.simulationCount}
      />
    </React.Suspense>
  );
}
