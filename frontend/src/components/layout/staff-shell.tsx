import { AppShell } from "@/components/layout/app-shell";
import { RequireRole } from "@/features/auth/components/require-role";
import { useAuthSync } from "@/lib/auth/use-auth-sync";

export function StaffShell() {
  useAuthSync();
  return (
    <RequireRole roles={["admin", "waiter", "kitchen"]}>
      <AppShell />
    </RequireRole>
  );
}
