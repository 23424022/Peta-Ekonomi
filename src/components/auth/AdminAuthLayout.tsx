import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface AdminAuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AdminAuthLayout({
  title,
  subtitle,
  children,
}: AdminAuthLayoutProps) {
  const hasSubtitle = Boolean(subtitle && subtitle.trim().length > 0);

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#edf5f1] px-4 py-6 pt-safe pb-safe">
      <div className="w-full max-w-[390px] space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#1f6e55]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Beranda
        </Link>

        <main className="rounded-2xl border border-[#1f6e55]/12 bg-white p-5 shadow-[0_12px_32px_-16px_rgba(14,45,35,0.14)] sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#143e31] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {title}
              </h1>
              {hasSubtitle && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {children}

          <div className="mt-5 border-t border-slate-100 pt-3.5 text-center text-xs text-slate-500">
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
