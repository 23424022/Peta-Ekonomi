import { Skeleton, TableRowSkeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
        <Skeleton className="glass-panel h-24 rounded-2xl" />
      </div>
      <div className="glass-surface overflow-hidden rounded-2xl p-4">
        <Skeleton className="mb-3 h-7 w-48" />
        <TableRowSkeleton columns={5} />
        <TableRowSkeleton columns={5} />
        <TableRowSkeleton columns={5} />
        <TableRowSkeleton columns={5} />
      </div>
    </div>
  );
}
