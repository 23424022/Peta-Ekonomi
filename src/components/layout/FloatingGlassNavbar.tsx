"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  Network,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import { ChatNotificationButton } from "@/components/chat/ChatNotificationCenter";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

const publicLinks = [
  { href: "/", label: "Beranda", icon: Home, exact: true },
  { href: "/peta", label: "Peta Usaha", icon: Compass, exact: false },
  { href: "/statistik", label: "Statistik", icon: BarChart3, exact: false },
  { href: "/jaringan", label: "Jaringan NU", icon: Network, exact: false },
];

export interface NavbarUserSummary {
  fullName: string;
  role: UserRole;
}

export function FloatingGlassNavbar({
  hideOnMobile = false,
  user = null,
}: {
  hideOnMobile?: boolean;
  user?: NavbarUserSummary | null;
}) {
  const pathname = usePathname();
  const dashboardHref = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <>
      {/* Top Bar Mobile Solid Putih Bersih agar Teks Halaman Tidak Tembus */}
      {!hideOnMobile && (
        <header className="sticky top-0 z-40 w-full border-b border-emerald-950/[0.08] bg-white/98 pt-safe shadow-[0_2px_14px_-4px_rgba(11,51,39,0.08)] backdrop-blur-md md:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-3.5">
            <BrandLogo href="/" />
            {user ? (
              <div className="flex items-center gap-2">
                {user.role !== "ADMIN" && (
                  <ChatNotificationButton
                    variant="navbar"
                    enableRealtime={false}
                  />
                )}
                <Link
                  href={dashboardHref}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-secondary)]/30 bg-[var(--color-soft-tint)] px-3 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[#dfefe8]"
                >
                  {user.role === "ADMIN" ? (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{user.role === "ADMIN" ? "Admin" : "Dashboard"}</span>
                </Link>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[var(--color-ink)] shadow-2xs transition-colors hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-soft-tint)]/60"
              >
                <LogIn
                  className="h-3.5 w-3.5 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                Masuk
              </Link>
            )}
          </div>
        </header>
      )}

      {/* Floating Liquid Glass Capsule Navbar untuk Desktop & Tablet */}
      <header className="sticky top-0 z-40 hidden px-6 pt-3.5 pt-safe md:block">
        <nav
          aria-label="Navigasi Utama Publik"
          className="glass-navbar mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-full px-4 py-2"
        >
          <BrandLogo href="/" />

          <div className="flex items-center gap-1 rounded-full border border-emerald-950/[0.07] bg-[#eef4f1]/75 p-1 shadow-[inset_0_1px_2px_rgba(11,51,39,0.04)]">
            {publicLinks.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : item.href === "/peta"
                ? pathname.startsWith("/peta") || pathname.startsWith("/usaha")
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-150",
                    active
                      ? "glass-pill-active text-[var(--color-primary)]"
                      : "text-[var(--color-ink-muted)] hover:bg-white/65 hover:text-[var(--color-ink)]"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {user?.role === "ADMIN" ? (
              <Link
                href="/admin"
                className="glass-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-105"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Portal Admin PCNU
              </Link>
            ) : (
              <>
                {user ? (
                  <>
                    <ChatNotificationButton variant="navbar" />
                    <Link
                      href={dashboardHref}
                      className="glass-btn-clear inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[var(--color-primary)] transition-all hover:bg-white/80"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      Dashboard Saya
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="glass-btn-clear inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[var(--color-ink)] transition-all hover:bg-white/80"
                  >
                    <LogIn
                      className="h-4 w-4 text-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                    Masuk
                  </Link>
                )}
                <Link
                  href="/dashboard/usaha/baru"
                  className="glass-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-105"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Daftarkan Usaha
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
