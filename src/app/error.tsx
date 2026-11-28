"use client";

import * as React from "react";
import Link from "next/link";
import { Home, RefreshCw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[75dvh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#1f6e55]/18 bg-white/95 p-6 text-center shadow-[0_20px_48px_-14px_rgba(14,45,35,0.2)] sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf5f1] text-sm font-extrabold text-[#143e31]">
          NU
        </div>
        <h1 className="text-lg font-extrabold text-[#143e31] sm:text-xl">
          Halaman Mengalami Gangguan
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Terjadi gangguan sementara saat memuat halaman Peta Perekonomian NU
          Sidoarjo. Silakan muat ulang atau kembali ke beranda.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1f6e55] px-4 text-xs font-semibold text-white transition hover:bg-[#143e31] sm:text-sm"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba Muat Ulang
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#1f6e55]/25 bg-[#edf5f1] px-4 text-xs font-semibold text-[#143e31] transition hover:bg-[#dfeee7] sm:text-sm"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
