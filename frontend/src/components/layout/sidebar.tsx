import logo from "@/assets/brand/cocinia-logo-dark.png";
import { NavLinks } from "@/components/layout/nav-links";
import { SignOutButton } from "@/components/layout/sign-out-button";
import type { StaffRole } from "@/lib/auth/roles";

export function Sidebar({ role }: { role: StaffRole }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r bg-card p-4 lg:flex">
      <img src={logo} alt="Cocinia" className="mb-6 h-7 w-auto self-start px-3" />
      <NavLinks role={role} />
      <SignOutButton />
    </aside>
  );
}
