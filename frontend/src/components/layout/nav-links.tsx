import {
  BookOpen,
  BotMessageSquare,
  CalendarDays,
  ChartColumn,
  ChefHat,
  ClipboardList,
  Database,
  LayoutDashboard,
  LayoutPanelTop,
  MonitorPlay,
  QrCode,
  Settings,
  Sparkles,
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

interface NavSection {
  title: string;
  items: NavItem[];
}

const ALL: StaffRole[] = ["admin", "waiter", "kitchen"];

const SECTIONS: NavSection[] = [
  {
    title: "General",
    items: [
      { to: "/staff", label: "Resumen", icon: LayoutDashboard, roles: ["admin"], end: true },
      { to: "/staff/assistant", label: "Asistente", icon: Sparkles, roles: ALL },
    ],
  },
  {
    title: "Servicio",
    items: [
      { to: "/staff/floor", label: "Salón", icon: UtensilsCrossed, roles: ["waiter", "admin"] },
      { to: "/staff/orders", label: "Pedidos", icon: ClipboardList, roles: ["waiter", "admin"] },
      { to: "/staff/kitchen", label: "Cocina", icon: ChefHat, roles: ["kitchen", "admin"] },
      { to: "/staff/board", label: "Pantalla de turnos", icon: MonitorPlay, roles: ALL },
      {
        to: "/staff/reservations",
        label: "Reservas",
        icon: CalendarDays,
        roles: ["waiter", "admin"],
      },
    ],
  },
  {
    title: "Análisis",
    items: [
      { to: "/staff/admin/reports", label: "Reportes", icon: ChartColumn, roles: ["admin"] },
      {
        to: "/staff/admin/assistant",
        label: "Rendimiento del bot",
        icon: BotMessageSquare,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "Gestión",
    items: [
      { to: "/staff/admin/menu", label: "Carta", icon: BookOpen, roles: ["admin"] },
      { to: "/staff/admin/tables", label: "Mesas y QR", icon: QrCode, roles: ["admin"] },
      {
        to: "/staff/admin/floor-plan",
        label: "Plano del salón",
        icon: LayoutPanelTop,
        roles: ["admin"],
      },
      { to: "/staff/admin/staff", label: "Personal", icon: Users, roles: ["admin"] },
      { to: "/staff/admin/knowledge", label: "Conocimiento", icon: Database, roles: ["admin"] },
      { to: "/staff/admin/settings", label: "Ajustes", icon: Settings, roles: ["admin"] },
    ],
  },
];

interface NavLinksProps {
  role: StaffRole;
  onNavigate?: () => void;
}

export function NavLinks({ role, onNavigate }: NavLinksProps) {
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(role)),
  })).filter((section) => section.items.length > 0);

  return (
    <nav
      aria-label="Navegación principal"
      className="scrollbar-thin -mr-2 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-2"
    >
      {sections.map((section) => (
        <div key={section.title} className="flex flex-col gap-1">
          <h2 className="px-3 pb-1 text-[0.6875rem] font-bold tracking-wider text-muted-foreground uppercase">
            {section.title}
          </h2>
          {section.items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex min-h-11 items-center gap-3 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-ink",
                  isActive &&
                    "bg-primary-50 text-primary-600 hover:bg-primary-50 hover:text-primary-600",
                )
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}
