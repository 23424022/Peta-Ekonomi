"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckSquare, Compass, Home, LayoutDashboard, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

export function MobileBottomNav({
  userRole = null,
  docked = false,
}: {
  userRole?: UserRole | null;
  docked?: boolean;
}) {
  const pathname = usePathname();
  const accountHref = userRole === "ADMIN" ? "/admin" : "/dashboard";

  const isVerifikasiActive =
    userRole === "ADMIN" && pathname.startsWith("/admin/verifikasi");
  const isDaftarActive =
    userRole !== "ADMIN" && pathname.startsWith("/dashboard/usaha/baru");

  const mobileTabs = [
    {
      href: "/",
      label: "Beranda",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      href: "/peta",
      label: "Peta",
      icon: Compass,
      isActive: pathname.startsWith("/peta") || pathname.startsWith("/usaha"),
    },
    userRole === "ADMIN"
      ? {
          href: "/admin/verifikasi",
          label: "Verifikasi",
          icon: CheckSquare,
          isActive: isVerifikasiActive,
        }
      : {
          href: "/dashboard/usaha/baru",
          label: "Daftar",
          icon: PlusCircle,
          isActive: isDaftarActive,
        },
    {
      href: accountHref,
      label: userRole === "ADMIN" ? "Admin" : "Akun",
      icon: LayoutDashboard,
      isActive:
        (pathname.startsWith("/dashboard") && !isDaftarActive) ||
        (pathname.startsWith("/admin") && !isVerifikasiActive),
    },
  ];

  if (docked) {
    return (
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="relative z-40 shrink-0 border-t border-slate-200/90 bg-white/95 px-2 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_-8px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid h-[50px] max-w-md grid-cols-4 gap-1">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-all duration-150",
                  item.isActive
                    ? "bg-[var(--color-soft-tint)] text-[var(--color-primary)]"
                    : "text-[var(--color-ink-muted)] hover:bg-slate-100/70 hover:text-[var(--color-ink)]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_-8px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-[50px] max-w-md grid-cols-4 gap-1">
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-all duration-150",
                item.isActive
                  ? "bg-[var(--color-soft-tint)] text-[var(--color-primary)]"
                  : "text-[var(--color-ink-muted)] hover:bg-slate-100/70 hover:text-[var(--color-ink)]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
