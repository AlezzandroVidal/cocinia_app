import { createBrowserRouter, Navigate, Outlet } from "react-router";

import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/features/admin/pages/dashboard-page";
import { MenuPage } from "@/features/admin/pages/menu-page";
import { SettingsPage } from "@/features/admin/pages/settings-page";
import { TablesPage } from "@/features/admin/pages/tables-page";
import { RequireRole } from "@/features/auth/components/require-role";
import { LoginPage } from "@/features/auth/pages/login-page";
import { TableLandingPage } from "@/features/customer/pages/table-landing-page";
import { KitchenPage } from "@/features/kitchen/pages/kitchen-page";
import { FloorPage } from "@/features/waiter/pages/floor-page";
import { OrdersPage } from "@/features/waiter/pages/orders-page";
import { PosPage } from "@/features/waiter/pages/pos-page";
import type { StaffRole } from "@/lib/auth/roles";

function only(roles: StaffRole[]) {
  return (
    <RequireRole roles={roles}>
      <Outlet />
    </RequireRole>
  );
}

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/staff" replace /> },
  { path: "/login", element: <LoginPage /> },
  {
    path: "/staff",
    element: (
      <RequireRole roles={["admin", "waiter", "kitchen"]}>
        <AppShell />
      </RequireRole>
    ),
    children: [
      {
        element: only(["admin"]),
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "admin/tables", element: <TablesPage /> },
          { path: "admin/menu", element: <MenuPage /> },
          { path: "admin/settings", element: <SettingsPage /> },
        ],
      },
      {
        element: only(["waiter", "admin"]),
        children: [
          { path: "floor", element: <FloorPage /> },
          { path: "orders", element: <OrdersPage /> },
          { path: "pos/:tableId", element: <PosPage /> },
        ],
      },
      {
        element: only(["kitchen", "admin"]),
        children: [{ path: "kitchen", element: <KitchenPage /> }],
      },
    ],
  },
  { path: "/r/:slug/mesa/:token", element: <TableLandingPage /> },
]);
