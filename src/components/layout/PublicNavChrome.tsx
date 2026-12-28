"use client";

import * as React from "react";
import {
  FloatingGlassNavbar,
  type NavbarUserSummary,
} from "@/components/layout/FloatingGlassNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { UserRole } from "@/types/database";

const PublicNavbarUserContext = React.createContext<NavbarUserSummary | null>(
  null
);

let cachedUser: NavbarUserSummary | null | undefined = undefined;
let inflightProfilePromise: Promise<NavbarUserSummary | null> | null = null;

async function fetchProfileSummary(): Promise<NavbarUserSummary | null> {
  if (inflightProfilePromise) return inflightProfilePromise;

  inflightProfilePromise = (async () => {
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json?.success || !json?.data) return null;
      const profile: NavbarUserSummary = {
        fullName: String(json.data.full_name || "Warga NU"),
        role: (json.data.role as UserRole) || "USER",
      };
      cachedUser = profile;
      return profile;
    } catch {
      return null;
    } finally {
      inflightProfilePromise = null;
    }
  })();

  return inflightProfilePromise;
}

/**
 * Provider client ringan agar layout publik & peta tetap 100% statis/ISR di CDN
 * tanpa memblokir SSR dengan query autentikasi per request.
 */
export function PublicNavbarProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = React.useState<NavbarUserSummary | null>(() =>
    cachedUser === undefined ? null : cachedUser
  );

  React.useEffect(() => {
    if (!isSupabaseConfigured()) {
      cachedUser = null;
      setUser(null);
      return;
    }

    let active = true;
    const supabase = createSupabaseBrowserClient();

    async function syncFromSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (!session?.user) {
        cachedUser = null;
        setUser(null);
        return;
      }

      if (cachedUser) {
        setUser(cachedUser);
        return;
      }

      // Fallback cepat dari metadata JWT sambil menunggu profil role akurat
      const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>;
      const fallbackName =
        (typeof meta.full_name === "string" && meta.full_name.trim()) ||
        (typeof meta.name === "string" && meta.name.trim()) ||
        session.user.email?.split("@")[0] ||
        "Warga NU";
      setUser((prev) => prev ?? { fullName: fallbackName, role: "USER" });

      const profile = await fetchProfileSummary();
      if (active && profile) {
        setUser(profile);
      }
    }

    void syncFromSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      if (!nextSession?.user) {
        cachedUser = null;
        setUser(null);
        return;
      }
      cachedUser = undefined;
      void fetchProfileSummary().then((profile) => {
        if (active) {
          setUser(profile);
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <PublicNavbarUserContext.Provider value={user}>
      {children}
    </PublicNavbarUserContext.Provider>
  );
}

export function PublicNavbarSlot({
  hideOnMobile = false,
}: {
  hideOnMobile?: boolean;
}) {
  const user = React.useContext(PublicNavbarUserContext);
  return <FloatingGlassNavbar hideOnMobile={hideOnMobile} user={user} />;
}

export function PublicBottomNavSlot({ docked = false }: { docked?: boolean }) {
  const user = React.useContext(PublicNavbarUserContext);
  return <MobileBottomNav userRole={user?.role ?? null} docked={docked} />;
}
