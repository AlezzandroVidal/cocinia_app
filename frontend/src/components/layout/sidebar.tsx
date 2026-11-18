import {
  BookOpen,
  ChartColumn,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Settings,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import { NavLink } from "react-router";

import logo from "@/assets/brand/cocinia-logo-dark.png";

import { cn } from "@/lib/utils";

const NAV = [
  { to: "/staff", label: "Panel", icon: LayoutDashboard, end: true },
  { to: "/staff/pos", label: "Pedidos", icon: ClipboardList },
  { to: "/staff/menu", label: "Carta", icon: BookOpen },
  { to: "/staff/tables", label: "Mesas", icon: UtensilsCrossed },
  { to: "/staff/team", label: "Personal", icon: Users },
  { to: "/staff/reports", label: "Reportes", icon: ChartColumn },
  { to: "/staff/settings", label: "Ajustes", icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r bg-card p-4 lg:flex">
      <img src={logo} alt="Cocinia" className="mb-6 h-7 w-auto self-start px-3" />
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted",
                isActive && "bg-primary-50 text-primary-600",
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <button className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted">
        <LogOut className="size-5" />
        Cerrar sesión
      </button>
    </aside>
  );
}
