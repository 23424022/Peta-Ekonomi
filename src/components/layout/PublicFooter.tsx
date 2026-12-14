import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

const footerLinks = [
  { href: "/peta", label: "Buka peta usaha" },
  { href: "/statistik", label: "Statistik & peta potensi" },
  { href: "/jaringan", label: "Jaringan & kemitraan NU" },
  { href: "/dashboard/usaha/baru", label: "Daftarkan usaha" },
  { href: "/dashboard", label: "Dashboard pemilik" },
  { href: "/privasi", label: "Privasi & tata kelola data" },
  { href: "/admin/login", label: "Masuk admin PCNU" },
];

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    // Padding bawah mobile memberi ruang untuk bottom nav + tombol Asisten NU yang melayang
    <footer className="mt-10 border-t border-emerald-950/8 bg-white/70 pb-[calc(9rem+env(safe-area-inset-bottom))] md:mt-16 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 md:pt-10">
        <div className="grid gap-7 md:grid-cols-[1.4fr_1fr_1fr] md:gap-10">
          <div className="space-y-3">
            <BrandLogo href="/" />
            <p className="max-w-sm text-[13px] leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Pusat Data, Pemetaan Potensi, dan Pengembangan Ekosistem Ekonomi
              Warga Nahdliyin di 18 kecamatan Sidoarjo, dikelola PCNU &amp; LPNU
              Kabupaten Sidoarjo.
            </p>
          </div>

          <nav aria-label="Tautan footer">
            <h2 className="mb-1 text-[11px] font-bold tracking-wider text-[var(--color-secondary)] uppercase">
              Menu
            </h2>
            <ul className="divide-y divide-emerald-950/6 md:divide-y-0">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-11 items-center justify-between gap-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-primary)] md:min-h-9"
                  >
                    {link.label}
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[var(--color-ink-muted)]/60 md:hidden"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-2.5">
            <h2 className="mb-2 text-[11px] font-bold tracking-wider text-[var(--color-secondary)] uppercase">
              Soal Data &amp; Privasi
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
              Usaha baru tampil di peta setelah diperiksa Admin LPNU. Dokumen
              NIB hanya dapat diakses pemilik usaha dan admin berwenang, tidak
              pernah dipublikasikan.
            </p>
            <Link
              href="/privasi"
              className="inline-flex text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              Baca Kebijakan Privasi &amp; Hak Koreksi Data &rarr;
            </Link>
          </div>
        </div>

        <div className="mt-7 border-t border-emerald-950/8 py-4 text-xs text-[var(--color-ink-muted)] md:mt-10 md:py-5">
          &copy; {year} Peta Perekonomian NU Sidoarjo. PCNU &amp; LPNU
          Kabupaten&nbsp;Sidoarjo.
        </div>
      </div>
    </footer>
  );
}
