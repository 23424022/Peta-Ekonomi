import { NetworkDirectoryClient } from "@/components/directory/NetworkDirectoryClient";
import { getPublicMapBootstrapData } from "@/lib/data/public-businesses";

export const dynamic = "force-dynamic";

export default async function JaringanPage() {
  const bootstrap = await getPublicMapBootstrapData();

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pt-4 pb-10 sm:px-6 sm:pt-7 sm:pb-14">
      <NetworkDirectoryClient
        initialBusinesses={bootstrap.initialBusinesses}
        districts={bootstrap.districts}
        isPrototypeMode={bootstrap.isPrototypeMode}
        hasSimulationData={bootstrap.hasSimulationData}
        simulationCount={bootstrap.simulationCount}
      />
    </div>
  );
}
