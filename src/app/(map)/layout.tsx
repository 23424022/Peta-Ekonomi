import { NuChatbotWidget } from "@/components/chat/NuChatbotWidget";
import {
  PublicBottomNavSlot,
  PublicNavbarProvider,
  PublicNavbarSlot,
} from "@/components/layout/PublicNavChrome";

export default function MapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PublicNavbarProvider>
      <div className="flex h-dvh flex-col overflow-hidden">
        <PublicNavbarSlot hideOnMobile />
        <main className="relative flex-1 overflow-hidden">{children}</main>
        <NuChatbotWidget desktopOnly />
        <PublicBottomNavSlot docked />
      </div>
    </PublicNavbarProvider>
  );
}
