import { MobileNav } from "@/components/layout/mobile-nav";
import { NotificationBell } from "@/components/layout/notification-bell";
import { StaffAssistant } from "@/components/layout/staff-assistant";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { StaffProfile } from "@/lib/auth/api";
import { ROLE_LABEL } from "@/lib/auth/roles";

export function Topbar({ profile }: { profile: StaffProfile }) {
  return (
    <header className="flex items-center gap-3">
      <MobileNav role={profile.role} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-muted-foreground">{profile.restaurantName}</div>
      </div>
      <StaffAssistant />
      <ThemeToggle />
      <NotificationBell />
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-full bg-primary-100 font-bold text-primary-700">
          {profile.fullName.charAt(0).toUpperCase()}
        </div>
        <div className="hidden text-sm leading-tight sm:block">
          <div className="font-bold text-ink">{profile.fullName}</div>
          <div className="text-muted-foreground">{ROLE_LABEL[profile.role]}</div>
        </div>
      </div>
    </header>
  );
}
