import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface AdminAuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AdminAuthLayout({
  title,
  subtitle,
  children,
}: AdminAuthLayoutProps) {
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#edf5f1] px-4 py-8 pt-safe pb-safe">
      <div className="w-full max-w-[420px] space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#1f6e55]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali ke Beranda
        </Link>

        <main className="rounded-2xl border border-[#1f6e55]/12 bg-white p-6 shadow-[0_12px_32px_-16px_rgba(14,45,35,0.14)] sm:p-8">
          <div className="mb-6">
            <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#143e31] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              {subtitle}
            </p>
          </div>

          {children}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Bukan Admin PCNU?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#1f6e55] hover:underline"
            >
              Masuk sebagai Pemilik Usaha
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
