"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  BusinessForm,
  type BusinessFormInitialData,
} from "@/components/owner/BusinessForm";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";

export default function AdminEditBusinessPage() {
  const params = useParams<{ id: string }>();
  const businessId = params?.id;

  const [initialData, setInitialData] =
    React.useState<BusinessFormInitialData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadDetail = React.useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/owner/businesses?id=${encodeURIComponent(businessId)}`
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        setErrorMessage(json?.error?.message ?? "Data usaha tidak ditemukan.");
        return;
      }
      setInitialData(json.data);
    } catch {
      setErrorMessage("Gagal mengambil data usaha.");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  React.useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return (
    <>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : errorMessage || !initialData ? (
        <ErrorState
          description={errorMessage ?? "Usaha tidak ditemukan."}
          onRetry={loadDetail}
        />
      ) : (
        <BusinessForm
          mode="edit"
          initialData={initialData}
          backHref="/admin/usaha"
        />
      )}
    </>
  );
}
