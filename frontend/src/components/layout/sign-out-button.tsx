import { LogOut } from "lucide-react";

import { useSignOut } from "@/lib/auth/use-sign-out";

export function SignOutButton() {
  const signOut = useSignOut();
  return (
    <button
      onClick={signOut}
      className="flex min-h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-ink"
    >
      <LogOut className="size-5" />
      Cerrar sesión
    </button>
  );
}
