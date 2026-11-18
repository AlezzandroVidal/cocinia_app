import { createBrowserRouter, Navigate } from "react-router";

import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/features/admin/pages/dashboard-page";
import { TableLandingPage } from "@/features/customer/pages/table-landing-page";
import { TakeOrderPage } from "@/features/waiter/pages/take-order-page";

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/staff" replace /> },
  {
    path: "/staff",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "pos", element: <TakeOrderPage /> },
    ],
  },
  { path: "/r/:slug/mesa/:token", element: <TableLandingPage /> },
]);
