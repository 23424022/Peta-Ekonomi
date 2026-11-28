import { NuChatbotWidget } from "@/components/chat/NuChatbotWidget";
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
    <div className="flex min-h-dvh w-full max-w-full flex-col overflow-x-clip">
      <FloatingGlassNavbar user={user} />
      <main className="w-full min-w-0 flex-1">{children}</main>
      <PublicFooter />
      <NuChatbotWidget />
      <MobileBottomNav userRole={user?.role ?? null} />
    </div>
  );
}
