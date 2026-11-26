import { Suspense } from "react";
import { RealtimeChatClient } from "@/components/chat/RealtimeChatClient";
import { Skeleton } from "@/components/ui/skeleton";

export default function OwnerMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-[460px] rounded-2xl" />
          <Skeleton className="h-[460px] rounded-2xl md:col-span-2" />
        </div>
      }
    >
      <RealtimeChatClient />
    </Suspense>
  );
}
