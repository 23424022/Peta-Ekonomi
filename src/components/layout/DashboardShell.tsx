"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  Compass,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PlusCircle,
  Store,
  Tags,
  UserCog,
} from "lucide-react";
import { ChatNotificationButton } from "@/components/chat/ChatNotificationCenter";
import {
  CollapsibleGlassSidebar,
  DashboardMobileTrigger,
  type DashboardRoleMode,
} from "@/components/layout/CollapsibleGlassSidebar";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  role: DashboardRoleMode;
  title?: string;
  unreadMessagesCount?: number;
  pendingVerificationCount?: number;
  children: React.ReactNode;
}

const routeTitles: Record<string, string> = {
  "/dashboard": "Ringkasan Usaha",
  "/dashboard/usaha": "Daftar Usaha Saya",
  "/dashboard/usaha/baru": "Tambah Usaha Baru",
  "/dashboard/pesan": "Pesan Masuk",
  "/dashboard/profil": "Pengaturan Profil",
  "/admin": "Dashboard Statistik",
  "/admin/verifikasi": "Antrean Verifikasi",
  "/admin/usaha": "Semua Data Usaha",
  "/admin/kategori": "Master Kategori",
  "/admin/pengguna": "Manajemen Pengguna",
  "/admin/aktivitas": "Riwayat Aktivitas",
  "/admin/export": "Export Laporan",
};

export function DashboardShell({
  role,
  title,
  unreadMessagesCount = 0,
  pendingVerificationCount = 0,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [liveUnreadMessages, setLiveUnreadMessages] =
    React.useState(unreadMessagesCount);

  React.useEffect(() => {
    setLiveUnreadMessages(unreadMessagesCount);
  }, [unreadMessagesCount]);

  const handleCloseMobile = React.useCallback(() => {
    setMobileOpen(false);
  }, []);

  const defaultTitle =
    role === "admin" ? "Dashboard Admin LPNU" : "Dashboard Pemilik Usaha";
  const resolvedTitle =
    title ??
    routeTitles[pathname] ??
    (pathname.startsWith("/dashboard/usaha/") && pathname.endsWith("/edit")
      ? "Edit & Perbaiki Usaha"
      : pathname.startsWith("/admin/usaha/") && pathname.endsWith("/edit")
      ? "Kelola Data Usaha"
      : defaultTitle);

  const ownerMobileTabs = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/usaha", label: "Usaha", icon: Store, exact: true },
    { href: "/dashboard/usaha/baru", label: "Tambah", icon: PlusCircle, exact: false },
    {
      href: "/dashboard/pesan",
      label: "Pesan",
      icon: MessageSquare,
      badge: liveUnreadMessages,
      exact: false,
    },
    { href: "/dashboard/profil", label: "Profil", icon: UserCog, exact: false },
  ];

  const adminMobileTabs = [
    { href: "/admin", label: "Statistik", icon: LayoutDashboard, exact: true },
    {
      href: "/admin/verifikasi",
      label: "Verifikasi",
      icon: CheckSquare,
      badge: pendingVerificationCount,
      exact: false,
    },
    { href: "/admin/usaha", label: "Usaha", icon: Store, exact: false },
    { href: "/admin/kategori", label: "Kategori", icon: Tags, exact: false },
  ];

  const mobileTabs = role === "admin" ? adminMobileTabs : ownerMobileTabs;

  return (
    <div className="flex min-h-dvh w-full">
      <CollapsibleGlassSidebar
        role={role}
        unreadMessagesCount={liveUnreadMessages}
        pendingVerificationCount={pendingVerificationCount}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        onCloseMobile={handleCloseMobile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Mobile Solid Putih & Desktop Liquid Glass Ramping */}
        <header className="sticky top-0 z-30 w-full border-b border-emerald-950/[0.08] bg-white/98 pt-safe shadow-[0_2px_12px_-4px_rgba(11,51,39,0.08)] backdrop-blur-md lg:border-b-0 lg:bg-transparent lg:px-4 lg:pt-3 lg:shadow-none lg:backdrop-blur-none">
          <div className="flex h-13 items-center justify-between gap-2 px-3.5 lg:glass-navbar lg:h-14 lg:rounded-2xl lg:px-4">
            <div className="flex min-w-0 items-center gap-2">
              {role === "admin" ? (
                <DashboardMobileTrigger onOpen={() => setMobileOpen(true)} />
              ) : (
                <div className="lg:hidden">
                  <BrandLogo href="/" compact />
                </div>
              )}
              <h1 className="font-display truncate text-sm font-bold tracking-[-0.02em] text-[var(--color-ink)] sm:text-base">
                {resolvedTitle}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {role === "owner" && (
                <ChatNotificationButton
                  variant="dashboard"
                  onUnreadCountChange={setLiveUnreadMessages}
                />
              )}
              <Link
                href="/peta"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[var(--color-secondary)]/30 bg-[var(--color-soft-tint)]/90 px-2.5 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[#dfefe8] sm:h-9 sm:px-3.5 sm:text-xs"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Lihat Peta Publik</span>
                <span className="sm:hidden">Peta</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 py-4 pb-20 sm:p-6 lg:px-6 lg:py-5 lg:pb-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Floating Liquid Glass Pill Bottom Tab Bar Khusus Mobile Dashboard */}
      <nav
        aria-label="Navigasi Cepat Dashboard Mobile"
        className="fixed inset-x-3 bottom-2.5 z-30 pb-safe lg:hidden"
      >
        <div className="glass-bottom-dock mx-auto grid h-[50px] max-w-sm grid-cols-5 gap-0.5 rounded-full px-1.5 py-1">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs font-semibold transition-colors",
                  active
                    ? "bg-[var(--color-soft-tint)] text-[var(--color-primary)]"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute top-0.5 right-2 inline-flex min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[9px] font-bold text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {role === "admin" && (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-full flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>Lainnya</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
