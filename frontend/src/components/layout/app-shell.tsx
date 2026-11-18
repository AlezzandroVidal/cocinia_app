import { Outlet } from "react-router";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
        <Topbar />
        <Outlet />
      </main>
    </div>
  );
}
