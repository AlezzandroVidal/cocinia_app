import { Users } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useStaff, useUpdateStaff } from "@/features/admin/api-operator";
import { InviteStaffPanel } from "@/features/admin/components/invite-staff-panel";
import { ROLE_LABEL, type StaffRole } from "@/lib/auth/roles";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";

export function StaffPage() {
  const staff = useStaff();
  const update = useUpdateStaff();
  const me = useStaffProfile().data?.id;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Personal"
        description="Quién puede ingresar y con qué rol."
        actions={<InviteStaffPanel />}
      />
      {staff.isError ? (
        <ErrorState onRetry={() => staff.refetch()} />
      ) : staff.isPending ? (
        <CardGridSkeleton count={2} />
      ) : staff.data.length === 0 ? (
        <EmptyState icon={Users} title="Aún no hay personal" action={<InviteStaffPanel />} />
      ) : (
        <Card className="overflow-x-auto p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Activo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.data.map((person) => {
                const self = person.id === me;
                return (
                  <TableRow key={person.id}>
                    <TableCell className="font-bold text-ink">
                      {person.full_name}{" "}
                      {self && (
                        <Badge variant="outline" className="ml-1 rounded-full">
                          Tú
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{person.email ?? "—"}</TableCell>
                    <TableCell>
                      <Select
                        value={person.role}
                        disabled={self}
                        onValueChange={(role) =>
                          update.mutate({ id: person.id, role: role as StaffRole })
                        }
                      >
                        <SelectTrigger className="w-36" aria-label={`Rol de ${person.full_name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => (
                            <SelectItem key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={person.is_active}
                        disabled={self}
                        aria-label={`${person.full_name} activo`}
                        onCheckedChange={(is_active) => update.mutate({ id: person.id, is_active })}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
