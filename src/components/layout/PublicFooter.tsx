import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

const exploreLinks = [
  { href: "/peta", label: "Peta usaha" },
  { href: "/statistik", label: "Statistik wilayah" },
  { href: "/jaringan", label: "Jaringan & kemitraan" },
  { href: "/privasi", label: "Privasi & data" },
];

const accountLinks = [
  { href: "/dashboard/usaha/baru", label: "Daftarkan usaha" },
  { href: "/dashboard", label: "Dashboard pemilik" },
  { href: "/login", label: "Masuk warga NU" },
  { href: "/admin/login", label: "Masuk admin PCNU" },
];

function FooterLinkGroup({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="font-display mb-2.5 text-sm font-semibold text-[var(--color-ink)]">
        {title}
      </h2>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-sm text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-primary)]"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    // Padding bawah mobile memberi ruang untuk bottom nav + tombol Asisten NU yang melayang
    <footer className="mt-12 border-t border-emerald-950/[0.08] bg-white pb-[calc(8rem+env(safe-area-inset-bottom))] md:mt-16 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 md:pt-12">
        <div className="grid gap-8 md:grid-cols-12 md:gap-10">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo href="/" />
            <p className="max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Pusat data, pemetaan potensi, dan pengembangan ekosistem ekonomi
              warga Nahdliyin di 18 kecamatan Sidoarjo, dikelola PCNU &amp; LPNU
              Kabupaten Sidoarjo.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 md:col-span-7 md:grid-cols-2 md:gap-10">
            <FooterLinkGroup title="Jelajahi" links={exploreLinks} />
            <FooterLinkGroup title="Akun" links={accountLinks} />
          </div>
        </div>

        <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-emerald-950/[0.08] bg-[var(--color-soft-tint)]/60 p-3.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <p>
            Usaha baru tampil di peta setelah diperiksa Admin LPNU. Dokumen NIB
            hanya dapat diakses pemilik usaha dan admin berwenang.{" "}
            <Link
              href="/privasi"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              Baca kebijakan privasi
            </Link>
          </p>
        </div>

        <div className="mt-6 border-t border-emerald-950/[0.08] py-5 text-xs text-[var(--color-ink-muted)]">
          &copy; {year} Peta Perekonomian NU Sidoarjo. PCNU &amp; LPNU
          Kabupaten&nbsp;Sidoarjo.
        </div>
      </div>
    </footer>
  );
}
