import { LogOut } from "lucide-react";

import { useSignOut } from "@/lib/auth/use-sign-out";

export function SignOutButton() {
  const signOut = useSignOut();
  return (
    <button
      onClick={signOut}
      className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
    >
      <LogOut className="size-5" />
      Cerrar sesión
    </button>
  );
}
