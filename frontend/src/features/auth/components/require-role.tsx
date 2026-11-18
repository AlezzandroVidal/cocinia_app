import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { ROLE_HOME, type StaffRole } from "@/lib/auth/roles";

interface RequireRoleProps {
  roles: StaffRole[];
  children: ReactNode;
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const { data: profile, isPending } = useStaffProfile();
  if (isPending) return <Skeleton className="m-6 h-40 rounded-lg" />;
  if (!profile) return <Navigate to="/login" replace />;
  if (!roles.includes(profile.role)) return <Navigate to={ROLE_HOME[profile.role]} replace />;
  return children;
}
