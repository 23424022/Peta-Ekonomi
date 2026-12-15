import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

// 4 link pertama tampil di mobile; sisanya hanya md+
const footerLinks = [
  { href: "/peta", label: "Peta usaha" },
  { href: "/dashboard/usaha/baru", label: "Daftarkan usaha" },
  { href: "/statistik", label: "Statistik wilayah" },
  { href: "/dashboard", label: "Dashboard pemilik" },
  { href: "/jaringan", label: "Jaringan & kemitraan" },
  { href: "/login", label: "Masuk warga NU" },
  { href: "/privasi", label: "Privasi & data" },
  { href: "/admin/login", label: "Masuk admin" },
];

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    // pb-28 di mobile: ruang untuk bottom nav + tombol Asisten NU yang melayang
    <footer className="mt-8 border-t border-[#D5DFD9] bg-[#E4EFE9]/60 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:mt-14 md:pt-10 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 md:grid-cols-12 md:gap-10">
          <div className="space-y-2 md:col-span-5 md:space-y-3">
            <BrandLogo href="/" />
            <p className="hidden max-w-sm text-sm leading-relaxed text-slate-600 md:block">
              Pusat data dan pemetaan usaha warga Nahdliyin di 18 kecamatan
              Sidoarjo, dikelola PCNU &amp; LPNU Kabupaten&nbsp;Sidoarjo.
            </p>
          </div>

          <nav aria-label="Tautan footer" className="md:col-span-7">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:mb-3 md:text-xs">
              Tautan
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs md:gap-x-6 md:gap-y-2.5 md:text-sm">
              {footerLinks.map((link, index) => (
                <li
                  key={link.href}
                  className={index < 4 ? "min-w-0" : "hidden min-w-0 md:block"}
                >
                  <Link
                    href={link.href}
                    className="block truncate py-2 text-slate-600 md:py-0.5 transition-colors hover:text-[var(--color-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 hidden items-start gap-2.5 rounded-xl border border-[#D5DFD9] bg-[#F9FBF9] p-3.5 text-sm leading-relaxed text-slate-600 md:flex">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <p>
            Usaha baru tampil di peta setelah diperiksa Admin LPNU. Dokumen
            legalitas hanya bisa dibuka pemilik usaha dan admin berwenang.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#D5DFD9] pt-4 text-[11px] text-slate-500 md:mt-6 md:pt-5 md:text-xs">
          <p className="min-w-0 truncate md:whitespace-normal">
            &copy; {year} Peta Perekonomian NU Sidoarjo
            <span className="hidden md:inline">
              . PCNU &amp; LPNU Kabupaten&nbsp;Sidoarjo.
            </span>
          </p>
          <Link
            href="/privasi"
            className="hidden font-semibold text-[var(--color-primary)] hover:underline md:inline"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
