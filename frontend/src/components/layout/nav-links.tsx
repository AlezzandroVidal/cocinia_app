import {
  BookOpen,
  BotMessageSquare,
  CalendarDays,
  ChartColumn,
  Database,
  LayoutPanelTop,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  QrCode,
  Settings,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router";

import type { StaffRole } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: StaffRole[];
  end?: boolean;
}

const NAV: NavItem[] = [
  { to: "/staff", label: "Panel", icon: LayoutDashboard, roles: ["admin"], end: true },
  { to: "/staff/floor", label: "Salón", icon: UtensilsCrossed, roles: ["waiter", "admin"] },
  { to: "/staff/orders", label: "Pedidos", icon: ClipboardList, roles: ["waiter", "admin"] },
  { to: "/staff/kitchen", label: "Cocina", icon: ChefHat, roles: ["kitchen", "admin"] },
  { to: "/staff/reservations", label: "Reservas", icon: CalendarDays, roles: ["waiter", "admin"] },
  { to: "/staff/admin/reports", label: "Reportes", icon: ChartColumn, roles: ["admin"] },
  {
    to: "/staff/admin/assistant",
    label: "Rendimiento del bot",
    icon: BotMessageSquare,
    roles: ["admin"],
  },
  { to: "/staff/admin/tables", label: "Mesas y QR", icon: QrCode, roles: ["admin"] },
  {
    to: "/staff/admin/floor-plan",
    label: "Plano del salón",
    icon: LayoutPanelTop,
    roles: ["admin"],
  },
  { to: "/staff/admin/menu", label: "Carta", icon: BookOpen, roles: ["admin"] },
  { to: "/staff/admin/staff", label: "Personal", icon: Users, roles: ["admin"] },
  { to: "/staff/admin/knowledge", label: "Conocimiento", icon: Database, roles: ["admin"] },
  { to: "/staff/admin/settings", label: "Ajustes", icon: Settings, roles: ["admin"] },
];

interface NavLinksProps {
  role: StaffRole;
  onNavigate?: () => void;
}

export function NavLinks({ role, onNavigate }: NavLinksProps) {
  return (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV.filter((item) => item.roles.includes(role)).map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted",
              isActive && "bg-primary-50 text-primary-600",
            )
          }
        >
          <Icon className="size-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
