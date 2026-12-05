import { createBrowserRouter, Outlet } from "react-router";

import { FlameLoader } from "@/components/feedback/flame-loader";
import { RequireRole } from "@/features/auth/components/require-role";
import type { StaffRole } from "@/lib/auth/roles";

function only(roles: StaffRole[]) {
  return (
    <RequireRole roles={roles}>
      <Outlet />
    </RequireRole>
  );
}

// Carga diferida: el comensal en 4G no descarga el código del personal
const page = (load: () => Promise<{ Component: React.ComponentType }>) => ({
  lazy: load,
  // Mientras llega el código de la pantalla se ve la llama encendiéndose
  hydrateFallbackElement: <FlameLoader fullScreen />,
});

export const router = createBrowserRouter([
  {
    path: "/",
    ...page(() =>
      import("@/features/landing/pages/landing-page").then((m) => ({ Component: m.LandingPage })),
    ),
  },
  {
    path: "/login",
    ...page(() =>
      import("@/features/auth/pages/login-page").then((m) => ({ Component: m.LoginPage })),
    ),
  },
  {
    path: "/staff",
    ...page(() =>
      import("@/components/layout/staff-shell").then((m) => ({ Component: m.StaffShell })),
    ),
    children: [
      {
        path: "assistant",
        ...page(() =>
          import("@/features/assistant/pages/assistant-page").then((m) => ({
            Component: m.AssistantPage,
          })),
        ),
      },
      {
        path: "board",
        ...page(() =>
          import("@/features/board/pages/board-page").then((m) => ({
            Component: m.BoardPage,
          })),
        ),
      },
      {
        element: only(["admin"]),
        children: [
          {
            index: true,
            ...page(() =>
              import("@/features/admin/pages/dashboard-page").then((m) => ({
                Component: m.DashboardPage,
              })),
            ),
          },
          {
            path: "admin/tables",
            ...page(() =>
              import("@/features/admin/pages/tables-page").then((m) => ({
                Component: m.TablesPage,
              })),
            ),
          },
          {
            path: "admin/floor-plan",
            ...page(() =>
              import("@/features/admin/pages/floor-plan-page").then((m) => ({
                Component: m.FloorPlanPage,
              })),
            ),
          },
          {
            path: "admin/staff",
            ...page(() =>
              import("@/features/admin/pages/staff-page").then((m) => ({ Component: m.StaffPage })),
            ),
          },
          {
            path: "admin/knowledge",
            ...page(() =>
              import("@/features/admin/pages/knowledge-page").then((m) => ({
                Component: m.KnowledgePage,
              })),
            ),
          },
          {
            path: "admin/reports",
            ...page(() =>
              import("@/features/admin/pages/reports-page").then((m) => ({
                Component: m.ReportsPage,
              })),
            ),
          },
          {
            path: "admin/assistant",
            ...page(() =>
              import("@/features/insights/pages/insights-page").then((m) => ({
                Component: m.InsightsPage,
              })),
            ),
          },
          {
            path: "admin/menu",
            ...page(() =>
              import("@/features/admin/pages/menu-page").then((m) => ({ Component: m.MenuPage })),
            ),
          },
          {
            path: "admin/settings",
            ...page(() =>
              import("@/features/admin/pages/settings-page").then((m) => ({
                Component: m.SettingsPage,
              })),
            ),
          },
        ],
      },
      {
        element: only(["waiter", "admin"]),
        children: [
          {
            path: "floor",
            ...page(() =>
              import("@/features/waiter/pages/floor-page").then((m) => ({
                Component: m.FloorPage,
              })),
            ),
          },
          {
            path: "reservations",
            ...page(() =>
              import("@/features/reservations/pages/reservations-page").then((m) => ({
                Component: m.ReservationsPage,
              })),
            ),
          },
          {
            path: "orders",
            ...page(() =>
              import("@/features/waiter/pages/orders-page").then((m) => ({
                Component: m.OrdersPage,
              })),
            ),
          },
          {
            path: "pos/:tableId",
            ...page(() =>
              import("@/features/waiter/pages/pos-page").then((m) => ({ Component: m.PosPage })),
            ),
          },
        ],
      },
      {
        element: only(["kitchen", "admin"]),
        children: [
          {
            path: "kitchen",
            ...page(() =>
              import("@/features/kitchen/pages/kitchen-page").then((m) => ({
                Component: m.KitchenPage,
              })),
            ),
          },
        ],
      },
    ],
  },
  {
    path: "/reservas/cancelar",
    ...page(() =>
      import("@/features/customer/pages/cancel-reservation-page").then((m) => ({
        Component: m.CancelReservationPage,
      })),
    ),
  },
  {
    path: "/r/:slug",
    ...page(() =>
      import("@/features/customer/pages/customer-menu-page").then((m) => ({
        Component: m.CustomerMenuPage,
      })),
    ),
  },
  {
    path: "/r/:slug/mesa/:token",
    ...page(() =>
      import("@/features/customer/pages/qr-entry-page").then((m) => ({ Component: m.QrEntryPage })),
    ),
  },
]);
