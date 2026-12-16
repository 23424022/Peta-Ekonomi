import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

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
    // pb-30 di mobile: ruang aman untuk bottom nav + tombol Asisten NU yang melayang
    <footer className="mt-10 border-t border-[#c4d5cc] bg-[#e8f0eb] pt-8 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:mt-14 md:pt-10 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-12 md:gap-10">
          <div className="space-y-2.5 md:col-span-5 md:space-y-3">
            <BrandLogo href="/" />
            <p className="max-w-sm text-sm leading-relaxed text-slate-600">
              Pusat data dan pemetaan usaha warga Nahdliyin di 18 kecamatan
              Sidoarjo, dikelola PCNU &amp; LPNU Kabupaten&nbsp;Sidoarjo.
            </p>
          </div>

          <nav aria-label="Tautan footer" className="md:col-span-7">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 md:mb-3">
              Tautan
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm md:gap-x-6 md:gap-y-2.5">
              {footerLinks.map((link) => (
                <li key={link.href} className="min-w-0">
                  <Link
                    href={link.href}
                    className="block truncate py-1.5 text-slate-600 transition-colors hover:text-[var(--color-primary)] md:py-0.5"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-950/[0.08] bg-[var(--color-soft-tint)]/55 p-3.5 text-sm leading-relaxed text-slate-600 md:mt-8">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <p>
            Usaha baru tampil di peta setelah diperiksa Admin LPNU. Dokumen
            legalitas hanya bisa dibuka pemilik usaha dan admin berwenang.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-emerald-950/[0.08] pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between md:mt-6 md:pt-5">
          <p className="min-w-0 truncate md:whitespace-normal">
            &copy; {year} Peta Perekonomian NU Sidoarjo. PCNU &amp; LPNU
            Kabupaten&nbsp;Sidoarjo.
          </p>
          <Link
            href="/privasi"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
