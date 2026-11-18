import { Outlet } from "react-router";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";

export function AppShell() {
  const { data: profile } = useStaffProfile();
  if (!profile) return null;
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar role={profile.role} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
        <Topbar profile={profile} />
        <Outlet />
      </main>
    </div>
  );
}
