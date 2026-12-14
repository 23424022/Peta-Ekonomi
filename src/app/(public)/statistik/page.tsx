import { PublicStatisticsClient } from "@/components/statistics/PublicStatisticsClient";

export const dynamic = "force-dynamic";

export default function StatistikPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-3 pt-4 pb-10 sm:px-6 sm:pt-7 sm:pb-14">
      <PublicStatisticsClient />
    </div>
  );
}
