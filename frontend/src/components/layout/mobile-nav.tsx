import { Menu } from "lucide-react";
import { useState } from "react";

import logo from "@/assets/brand/cocinia-logo-dark.png";
import { NavLinks } from "@/components/layout/nav-links";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { StaffRole } from "@/lib/auth/roles";

export function MobileNav({ role }: { role: StaffRole }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="size-11 lg:hidden" aria-label="Abrir menú">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-4">
        <SheetTitle asChild>
          <img src={logo} alt="Cocinia" className="mb-4 h-7 w-auto self-start px-3" />
        </SheetTitle>
        <NavLinks role={role} onNavigate={() => setOpen(false)} />
        <SignOutButton />
      </SheetContent>
    </Sheet>
  );
}
