import { Menu } from "lucide-react";
import { useState } from "react";

import { BrandLogo } from "@/components/layout/brand-logo";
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
      <SheetContent side="left" className="flex w-72 flex-col gap-4 p-4">
        <SheetTitle className="sr-only">Menú</SheetTitle>
        <BrandLogo className="h-7 self-start px-3" />
        <NavLinks role={role} onNavigate={() => setOpen(false)} />
        <div className="border-t pt-3">
          <SignOutButton />
        </div>
      </SheetContent>
    </Sheet>
  );
}
