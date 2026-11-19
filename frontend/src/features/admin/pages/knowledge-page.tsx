import { Database, RefreshCw, Trash2, TriangleAlert } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDeleteChunk, useKnowledge, useReindex } from "@/features/admin/api-operator";
import { AddKnowledgePanel, SOURCE_LABEL } from "@/features/admin/components/add-knowledge-panel";

export function KnowledgePage() {
  const knowledge = useKnowledge();
  const reindex = useReindex();
  const remove = useDeleteChunk();

  if (knowledge.isError) return <ErrorState onRetry={() => knowledge.refetch()} />;
  if (knowledge.isPending) return <CardGridSkeleton count={3} />;

  const { chunks, total, embedded } = knowledge.data;
  const bySource = new Map<string, typeof chunks>();
  chunks.forEach((chunk) =>
    bySource.set(chunk.source, [...(bySource.get(chunk.source) ?? []), chunk]),
  );
  const groups = [...bySource.entries()];
  const actions = (
    <>
      <Button
        variant="soft"
        className="min-h-11"
        disabled={reindex.isPending}
        onClick={() => reindex.mutate()}
      >
        <RefreshCw className={reindex.isPending ? "animate-spin" : undefined} />
        Reindexar
      </Button>
      <AddKnowledgePanel />
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Base de conocimiento"
        description="Lo que el asistente sabe del local, además de la carta."
        actions={actions}
      />
      <Card className="flex flex-wrap items-center gap-4 p-4 text-sm">
        <span>
          <b className="text-ink">{total}</b> fragmentos
        </span>
        <span>
          <b className="text-ink">{embedded}</b> con búsqueda semántica
        </span>
        {embedded < total && (
          <span className="flex items-center gap-1 text-primary-600">
            <TriangleAlert className="size-4" />
            Sin clave de Gemini se busca solo por texto. Pégala en backend/.env y pulsa Reindexar.
          </span>
        )}
      </Card>
      {total === 0 ? (
        <EmptyState
          icon={Database}
          title="Aún no hay información"
          description="Añade horarios, pagos o políticas."
          action={<AddKnowledgePanel />}
        />
      ) : (
        groups.map(([source, items]) => (
          <section key={source} className="flex flex-col gap-2">
            <h2 className="font-bold text-ink">
              {SOURCE_LABEL[source] ?? source} · {items.length}
            </h2>
            {items.map((chunk) => (
              <Card key={chunk.id} className="flex items-start gap-3 p-3 text-sm">
                <p className="flex-1 text-ink">{chunk.content}</p>
                {source !== "menu" && (
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 hover:text-danger"
                        aria-label="Eliminar fragmento"
                      >
                        <Trash2 />
                      </Button>
                    }
                    title="¿Eliminar este fragmento?"
                    description="El asistente dejará de usar esta información."
                    confirmLabel="Eliminar"
                    onConfirm={() => remove.mutate(chunk.id)}
                  />
                )}
              </Card>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
