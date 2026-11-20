import { BrandLogo } from "@/components/layout/brand-logo";
import { NavLinks } from "@/components/layout/nav-links";
import { SignOutButton } from "@/components/layout/sign-out-button";
import type { StaffRole } from "@/lib/auth/roles";

export function Sidebar({ role }: { role: StaffRole }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 border-r bg-card p-4 lg:flex">
      <BrandLogo className="h-7 self-start px-3" />
      <NavLinks role={role} />
      <div className="border-t pt-3">
        <SignOutButton />
      </div>
    </aside>
  );
}
