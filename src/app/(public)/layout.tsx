import { NuChatbotWidget } from "@/components/chat/NuChatbotWidget";
import { PublicFooter } from "@/components/layout/PublicFooter";
import {
  PublicBottomNavSlot,
  PublicNavbarProvider,
  PublicNavbarSlot,
} from "@/components/layout/PublicNavChrome";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PublicNavbarProvider>
      <div className="flex min-h-dvh w-full max-w-full flex-col overflow-x-clip">
        <PublicNavbarSlot />
        <main className="w-full min-w-0 flex-1">{children}</main>
        <PublicFooter />
        <NuChatbotWidget />
        <PublicBottomNavSlot />
      </div>
    </PublicNavbarProvider>
  );
}
