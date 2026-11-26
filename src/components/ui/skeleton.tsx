import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-xl bg-slate-200/75",
        className
      )}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="glass-surface rounded-2xl p-5 space-y-3">
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-4 border-b border-slate-200/70 py-3.5 px-4">
      {Array.from({ length: columns }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn("h-4 flex-1", index === 0 && "max-w-44")}
        />
      ))}
    </div>
  );
}

export function MapShellSkeleton() {
  return (
    <div className="glass-surface relative h-[65vh] min-h-[420px] w-full overflow-hidden rounded-3xl p-5">
      <div className="flex h-full flex-col justify-between">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-64 rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
        <div className="mx-auto text-center space-y-2">
          <Skeleton className="mx-auto h-12 w-12 rounded-full" />
          <Skeleton className="mx-auto h-4 w-48" />
        </div>
        <div className="flex justify-end">
          <Skeleton className="h-11 w-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
