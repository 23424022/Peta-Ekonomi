"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Store,
  Tags,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";

export type DashboardRoleMode = "owner" | "admin";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  exact?: boolean;
}

interface CollapsibleGlassSidebarProps {
  role: DashboardRoleMode;
  unreadMessagesCount?: number;
  pendingVerificationCount?: number;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function CollapsibleGlassSidebar({
  role,
  unreadMessagesCount = 0,
  pendingVerificationCount = 0,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: CollapsibleGlassSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleSignOut = React.useCallback(async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } finally {
      router.push(role === "admin" ? "/admin/login" : "/login");
      router.refresh();
    }
  }, [router, role]);

  const ownerItems: NavItem[] = [
    { href: "/dashboard", label: "Ringkasan Usaha", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/usaha", label: "Daftar Usaha Saya", icon: Store, exact: true },
    { href: "/dashboard/usaha/baru", label: "Tambah Usaha Baru", icon: PlusCircle },
    {
      href: "/dashboard/pesan",
      label: "Pesan Masuk",
      icon: MessageSquare,
      badge: unreadMessagesCount,
    },
    { href: "/dashboard/profil", label: "Pengaturan Profil & Akun", icon: UserCog },
  ];

  const adminItems: NavItem[] = [
    { href: "/admin", label: "Dashboard Statistik", icon: LayoutDashboard, exact: true },
    {
      href: "/admin/verifikasi",
      label: "Antrean Verifikasi",
      icon: CheckSquare,
      badge: pendingVerificationCount,
    },
    { href: "/admin/usaha", label: "Semua Data Usaha", icon: Store },
    { href: "/admin/kategori", label: "Master Kategori", icon: Tags },
    { href: "/admin/pengguna", label: "Manajemen Pengguna", icon: Users },
    { href: "/admin/aktivitas", label: "Riwayat Aktivitas", icon: History },
    { href: "/admin/export", label: "Export Laporan", icon: Download },
  ];

  const items = role === "admin" ? adminItems : ownerItems;

  React.useEffect(() => {
    onCloseMobile();
  }, [pathname, onCloseMobile]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileOpen, onCloseMobile]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const renderNavLinks = (isMini: boolean) => (
    <nav
      aria-label={
        role === "admin" ? "Menu Sidebar Admin" : "Menu Sidebar Pemilik Usaha"
      }
      className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            title={isMini ? item.label : undefined}
            className={cn(
              "group relative flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-sm font-semibold transition-all",
              isMini && "justify-center px-2",
              active
                ? "glass-pill-active text-[var(--color-primary)]"
                : "text-[var(--color-ink-muted)] hover:bg-white/45 hover:text-[var(--color-ink)]"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {!isMini && <span className="flex-1 truncate">{item.label}</span>}
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={cn(
                  "inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1.5 py-0.5 text-[11px] font-bold text-white",
                  isMini && "absolute top-1.5 right-1.5"
                )}
              >
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </Link>
        );
      })}

      <div className="mt-auto space-y-2 pt-4">
        <div className="mb-2 border-t border-white/70" />
        <Link
          href="/peta"
          title={isMini ? "Lihat Peta Publik" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-2xl border border-[var(--color-secondary)]/25 bg-[var(--color-soft-tint)]/80 px-3 py-2.5 text-sm font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-soft-tint)]",
            isMini && "justify-center px-2"
          )}
        >
          <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
          {!isMini && <span>Lihat Peta Publik</span>}
        </Link>

        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          title={isMini ? "Keluar Akun" : undefined}
          className={cn(
            "flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/70 px-3 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100/80 disabled:opacity-50",
            isMini && "justify-center px-2"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isMini && <span>{signingOut ? "Keluar..." : "Keluar Akun"}</span>}
        </button>
      </div>
    </nav>
  );

  return (
    <>
      {/* Floating Liquid Glass Sidebar Desktop */}
      <aside
        className={cn(
          "glass-sidebar hidden shrink-0 flex-col transition-all duration-200 lg:sticky lg:top-3 lg:m-3 lg:flex lg:h-[calc(100dvh-24px)] lg:rounded-3xl",
          collapsed ? "w-20" : "w-72"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2 border-b border-white/70 px-3.5 py-3",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <BrandLogo
            href="/"
            compact={collapsed}
            className={collapsed ? undefined : "min-w-0 flex-1"}
          />
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Perkecil sidebar"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-primary)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-white/60 py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Perluas sidebar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-white/70 hover:text-[var(--color-primary)] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}

        {!collapsed && (
          <div className="px-4 pt-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold",
                role === "admin"
                  ? "glass-btn-primary text-white"
                  : "bg-[var(--color-soft-tint)]/90 text-[var(--color-primary)] ring-1 ring-[var(--color-secondary)]/25"
              )}
            >
              {role === "admin" ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {role === "admin" ? "Admin PCNU Sidoarjo" : "Panel Pemilik Usaha"}
            </span>
          </div>
        )}

        {renderNavLinks(collapsed)}
      </aside>

      {/* Slide-Over Liquid Glass Drawer Mobile & Tablet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex p-2.5 lg:hidden">
          <button
            type="button"
            aria-label="Tutup panel navigasi"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm"
          />
          <aside className="glass-sidebar relative z-10 flex h-full w-72 max-w-[84vw] flex-col rounded-3xl pt-safe pb-safe">
            <div className="flex items-center justify-between gap-2 border-b border-white/70 px-3.5 py-3">
              <BrandLogo href="/" className="min-w-0 flex-1" />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu sidebar"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink)] hover:bg-white/70"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="px-4 pt-3">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold",
                  role === "admin"
                    ? "glass-btn-primary text-white"
                    : "bg-[var(--color-soft-tint)]/90 text-[var(--color-primary)] ring-1 ring-[var(--color-secondary)]/25"
                )}
              >
                {role === "admin" ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {role === "admin" ? "Admin PCNU Sidoarjo" : "Panel Pemilik Usaha"}
              </span>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}
    </>
  );
}

export function DashboardMobileTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Buka menu navigasi dashboard"
      className="glass-panel inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--color-ink)] hover:bg-white lg:hidden cursor-pointer"
    >
      <Menu className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
