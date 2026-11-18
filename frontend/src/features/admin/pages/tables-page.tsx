import { QrCode, RefreshCw } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRegenerateQr, useUpdateTable } from "@/features/admin/api";
import { CreateTablesDialog } from "@/features/admin/components/create-tables-dialog";
import { TableQrDialog } from "@/features/admin/components/table-qr-dialog";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { useTables } from "@/lib/resources/tables";

export function TablesPage() {
  const tables = useTables();
  const slug = useStaffProfile().data?.restaurantSlug ?? "";
  const update = useUpdateTable();
  const regenerate = useRegenerateQr();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mesas y QR"
        description="Cada mesa tiene su propio código."
        actions={<CreateTablesDialog />}
      />
      {tables.isError ? (
        <ErrorState onRetry={() => tables.refetch()} />
      ) : tables.isPending ? (
        <CardGridSkeleton count={2} />
      ) : tables.data.length === 0 ? (
        <EmptyState icon={QrCode} title="Aún no hay mesas" action={<CreateTablesDialog />} />
      ) : (
        <Card className="overflow-x-auto p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mesa</TableHead>
                <TableHead>Asientos</TableHead>
                <TableHead>Activa</TableHead>
                <TableHead className="text-right">QR</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tables.data.map((table) => (
                <TableRow key={table.id}>
                  <TableCell className="font-bold text-ink">Mesa {table.number}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      defaultValue={table.seats}
                      aria-label={`Asientos de la mesa ${table.number}`}
                      className="w-20"
                      onBlur={(e) => {
                        const seats = Number(e.target.value);
                        if (seats !== table.seats && seats >= 1 && seats <= 20)
                          update.mutate({ id: table.id, seats });
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={table.is_active}
                      aria-label={`Mesa ${table.number} activa`}
                      onCheckedChange={(is_active) => update.mutate({ id: table.id, is_active })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <TableQrDialog table={table} slug={slug} />
                      <ConfirmDialog
                        trigger={
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-11"
                            aria-label={`Regenerar QR de la mesa ${table.number}`}
                          >
                            <RefreshCw />
                          </Button>
                        }
                        title={`¿Regenerar el QR de la mesa ${table.number}?`}
                        description="El código impreso dejará de funcionar. Úsalo si el QR se filtró."
                        confirmLabel="Regenerar"
                        onConfirm={() => regenerate.mutate(table.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
