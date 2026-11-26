import Link from "next/link";
import { WifiOff } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md text-center">
        <CardContent className="space-y-4 p-8">
          <div className="flex justify-center">
            <BrandLogo href="/" compact />
          </div>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
            <WifiOff className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[var(--color-ink)]">
            Koneksi Internet Terputus
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Aplikasi Peta Perekonomian NU Sidoarjo membutuhkan koneksi internet untuk
            memuat peta terbaru dan percakapan real-time. Periksa jaringan Anda
            lalu muat ulang halaman.
          </p>
          <Link
            href="/peta"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
          >
            Coba Buka Peta Kembali
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
