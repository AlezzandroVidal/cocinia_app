import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ChartCardProps {
  title: string;
  description?: string;
  chart: ReactNode;
  columns: string[];
  rows: (string | number)[][];
  empty: boolean;
  emptyText?: string;
}

export function ChartCard({
  title,
  description,
  chart,
  columns,
  rows,
  empty,
  emptyText = "Sin ventas en este periodo.",
}: ChartCardProps) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <Tabs defaultValue="chart" className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-bold text-ink">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          <TabsList aria-label={`Vista de ${title}`}>
            <TabsTrigger value="chart">Gráfico</TabsTrigger>
            <TabsTrigger value="table">Tabla</TabsTrigger>
          </TabsList>
        </div>
        {empty ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <>
            <TabsContent value="chart">{chart}</TabsContent>
            <TabsContent value="table" className="max-h-72 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columns.map((c) => (
                      <TableHead key={c}>{c}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, i) => (
                    <TableRow key={i}>
                      {row.map((cell, j) => (
                        <TableCell key={j}>{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </>
        )}
      </Tabs>
    </Card>
  );
}
