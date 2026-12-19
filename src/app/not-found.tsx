import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10 pt-safe pb-safe">
      <Card className="w-full max-w-md border-[#c4d5cc] text-center">
        <CardContent className="space-y-4 p-7">
          <div className="flex justify-center">
            <BrandLogo href="/" compact />
          </div>
          <p className="text-4xl font-extrabold tracking-tight text-[#064E3B]">
            404
          </p>
          <h1 className="text-xl font-bold text-[#0e211a]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm leading-relaxed text-[#445b53]">
            Tautan yang Anda buka tidak tersedia atau telah dipindahkan.
            Silakan kembali ke beranda atau jelajahi Peta Perekonomian NU Sidoarjo.
          </p>
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <Link
              href="/"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#c4d5cc] bg-white px-4 py-2.5 text-sm font-semibold text-[#0e211a] transition-colors hover:bg-[#e8f0eb]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Beranda
            </Link>
            <Link
              href="/peta"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Buka Peta
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
