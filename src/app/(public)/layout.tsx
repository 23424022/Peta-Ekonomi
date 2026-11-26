import { FloatingGlassNavbar } from "@/components/layout/FloatingGlassNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { getOptionalNavbarUser } from "@/lib/data/public-businesses";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getOptionalNavbarUser();

  return (
    <div className="flex min-h-dvh flex-col">
      <FloatingGlassNavbar user={user} />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <MobileBottomNav userRole={user?.role ?? null} />
    </div>
  );
}
