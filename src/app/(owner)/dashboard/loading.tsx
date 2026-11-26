import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function OwnerDashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}
