import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";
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
    <footer className="mt-4 border-t border-slate-200 bg-white md:mt-14">
      {/* Footer Mobile (< md): ultra-compact di atas docked bottom bar */}
      <div className="flex flex-col items-center gap-1 px-4 pt-3.5 pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-center md:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0e211a]"
        >
          <span className="flex h-4 w-4 items-center justify-center rounded-md bg-[#064E3B] text-white">
            <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
          <span>Peta Perekonomian NU Sidoarjo</span>
        </Link>

        <div className="flex items-center gap-2 text-[10px] font-medium text-[#047857]">
          <Link href="/dashboard" className="hover:underline">
            Dashboard Pemilik
          </Link>
          <span aria-hidden="true" className="text-[#445b53]/50">
            &middot;
          </span>
          <Link href="/admin/login" className="hover:underline">
            Admin PCNU
          </Link>
        </div>

        <p className="text-[9.5px] text-[#445b53]">
          &copy; {year} PCNU &amp; LPNU Kabupaten Sidoarjo
        </p>
      </div>

      {/* Footer Desktop (md+) */}
      <div className="mx-auto hidden max-w-7xl px-6 py-10 md:block">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo href="/" />
            <p className="max-w-sm text-sm leading-relaxed text-slate-600">
              Pusat data dan pemetaan usaha warga Nahdliyin di 18 kecamatan
              Sidoarjo, dikelola PCNU &amp; LPNU Kabupaten&nbsp;Sidoarjo.
            </p>
          </div>

          <nav aria-label="Tautan footer" className="md:col-span-7">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tautan
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
              {footerLinks.map((link) => (
                <li key={link.href} className="min-w-0">
                  <Link
                    href={link.href}
                    className="block truncate py-0.5 text-slate-600 transition-colors hover:text-[var(--color-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-emerald-950/[0.08] bg-[var(--color-soft-tint)]/55 p-3.5 text-sm leading-relaxed text-slate-600">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <p>
            Usaha baru tampil di peta setelah diperiksa Admin LPNU. Dokumen
            legalitas hanya bisa dibuka pemilik usaha dan admin berwenang.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-emerald-950/[0.08] pt-5 text-xs text-slate-500">
          <p>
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
