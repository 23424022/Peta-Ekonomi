import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

export function PublicFooter() {
  return (
    <footer className="mt-6 px-3 pb-24 sm:px-6 md:mt-16 md:pb-8">
      <div className="glass-surface mx-auto max-w-7xl overflow-hidden rounded-2xl sm:rounded-3xl">
        <div className="grid gap-4 px-4 py-5 sm:px-6 md:grid-cols-3 md:gap-8 md:py-9">
          <div className="space-y-2">
            <BrandLogo href="/" />
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Direktori dan pemetaan usaha digital kerja sama{" "}
              <strong className="text-[var(--color-ink)]">
                PCNU Kabupaten Sidoarjo
              </strong>{" "}
              dan <strong className="text-[var(--color-ink)]">LPNU</strong> untuk
              ekonomi warga Nahdliyin di 18 kecamatan.
            </p>
          </div>

          <div className="space-y-1.5 md:space-y-2">
            <h4 className="text-xs font-bold text-[var(--color-ink)] sm:text-sm">
              Navigasi Cepat
            </h4>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-[var(--color-ink-muted)] md:grid-cols-1 md:text-sm">
              <li>
                <Link href="/peta" className="hover:text-[var(--color-primary)]">
                  Peta Perekonomian NU Sidoarjo
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/usaha/baru"
                  className="hover:text-[var(--color-primary)]"
                >
                  Daftarkan Usaha
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-[var(--color-primary)]"
                >
                  Dashboard Pemilik Usaha
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="hover:text-[var(--color-primary)]"
                >
                  Login Admin PCNU
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-1.5 md:space-y-2">
            <h4 className="text-xs font-bold text-[var(--color-ink)] sm:text-sm">
              Ketentuan Data &amp; Privasi
            </h4>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Hanya usaha terverifikasi admin yang tampil pada peta publik.
              Dokumen NIB bersifat privat dan tidak pernah dipublikasikan.
            </p>
          </div>
        </div>

        <div className="border-t border-white/70 bg-white/25 px-4 py-3 text-center text-[11px] text-[var(--color-ink-muted)] sm:text-xs">
          &copy; {new Date().getFullYear()} Peta Perekonomian NU Sidoarjo — PCNU &amp; LPNU
          Kabupaten Sidoarjo.
        </div>
      </div>
    </footer>
  );
}
