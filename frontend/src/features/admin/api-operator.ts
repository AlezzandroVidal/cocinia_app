import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";

export type StaffMember = Schemas["StaffOut"];
export type StaffInvited = Schemas["StaffInvited"];
export type Knowledge = Schemas["KnowledgeOut"];
export type ImportedItem = Schemas["ImportedItem-Output"];

const keys = {
  staff: ["staff"] as const,
  knowledge: ["knowledge"] as const,
};

function useAction<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  invalidate: QueryKey[],
  success?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      if (success) toast.success(success);
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useStaff = () =>
  useQuery({ queryKey: keys.staff, queryFn: () => api<StaffMember[]>("/staff") });

export const useInviteStaff = () =>
  useAction(
    (body: Schemas["StaffInvite"]) => api<StaffInvited>("/staff", { method: "POST", body }),
    [keys.staff],
  );

export const useUpdateStaff = () =>
  useAction(
    ({ id, ...body }: Schemas["StaffUpdate"] & { id: string }) =>
      api<StaffMember>(`/staff/${id}`, { method: "PATCH", body }),
    [keys.staff],
    "Personal actualizado",
  );

export const useKnowledge = () =>
  useQuery({ queryKey: keys.knowledge, queryFn: () => api<Knowledge>("/knowledge") });

export const useAddDocument = () =>
  useAction(
    (body: Schemas["DocumentIn"]) => api("/knowledge", { method: "POST", body }),
    [keys.knowledge],
    "Información añadida",
  );

export const useUploadDocument = () =>
  useAction(
    ({ file, source }: { file: File; source: string }) => {
      const form = new FormData();
      form.append("file", file);
      form.append("source", source);
      return api("/knowledge/upload", { method: "POST", form });
    },
    [keys.knowledge],
    "Archivo indexado",
  );

export const useDeleteChunk = () =>
  useAction(
    (id: string) => api(`/knowledge/${id}`, { method: "DELETE" }),
    [keys.knowledge],
    "Fragmento eliminado",
  );

export const useReindex = () =>
  useAction(
    () => api<Schemas["ReindexOut"]>("/knowledge/reindex", { method: "POST" }),
    [keys.knowledge],
    "Base reindexada",
  );

export const usePreviewImport = () =>
  useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<{ items: ImportedItem[] }>("/menu/import-image", { method: "POST", form });
    },
    onError: (error) => toast.error(error.message),
  });

export const useSaveImport = () =>
  useAction(
    (items: ImportedItem[]) =>
      api<Schemas["ImportResult"]>("/menu/import", { method: "POST", body: { items } }),
    [["menu"], keys.knowledge],
  );

export const usePreviewLayout = () =>
  useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<Schemas["LayoutProposal"]>("/tables/layout-from-photo", { method: "POST", form });
    },
    onError: (error) => toast.error(error.message),
  });
