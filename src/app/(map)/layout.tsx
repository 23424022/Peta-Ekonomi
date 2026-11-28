import { NuChatbotWidget } from "@/components/chat/NuChatbotWidget";
import { FloatingGlassNavbar } from "@/components/layout/FloatingGlassNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { getOptionalNavbarUser } from "@/lib/data/public-businesses";

export default async function MapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getOptionalNavbarUser();

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <FloatingGlassNavbar hideOnMobile user={user} />
      <main className="relative flex-1 overflow-hidden">{children}</main>
      <NuChatbotWidget desktopOnly />
      <MobileBottomNav userRole={user?.role ?? null} docked />
    </div>
  );
}
