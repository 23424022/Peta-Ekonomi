import { DashboardShell } from "@/components/layout/DashboardShell";

export default function OwnerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell role="owner">{children}</DashboardShell>;
}
