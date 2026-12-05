import { Outlet } from "react-router";

import { FueguitoFab } from "@/components/layout/fueguito-fab";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { StaffProfile } from "@/lib/auth/api";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { useStaffNotifications } from "@/lib/use-staff-notifications";

function StaffNotifications({ profile }: { profile: StaffProfile }) {
  useStaffNotifications(profile.role);
  return null;
}

export function AppShell() {
  const { data: profile } = useStaffProfile();
  if (!profile) return null;
  return (
    <div className="flex min-h-screen bg-canvas">
      <StaffNotifications profile={profile} />
      <Sidebar role={profile.role} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
        <Topbar profile={profile} />
        <Outlet />
      </main>
      <FueguitoFab />
    </div>
  );
}
