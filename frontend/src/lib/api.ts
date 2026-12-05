import type { components } from "@/lib/api.types";

export type Schemas = components["schemas"];

const API_URL = import.meta.env.VITE_API_URL ?? "";

export interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  tableSession?: string;
  /** Visitante anónimo de la landing (POST /public/visit) */
  visitor?: string;
  anonymous?: boolean;
  form?: FormData;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function staffToken() {
  // Carga diferida: el comensal (X-Table-Session) no descarga supabase-js
  const { getSupabase } = await import("@/lib/supabase");
  const { data } = await getSupabase().auth.getSession();
  return data.session?.access_token;
}

export async function apiFetch(path: string, options: ApiOptions = {}): Promise<Response> {
  const { body, tableSession, visitor, anonymous, form, headers, ...init } = options;
  const token = tableSession || visitor || anonymous ? undefined : await staffToken();
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: {
      ...(!form && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(tableSession && { "X-Table-Session": tableSession }),
      ...(visitor && { "X-Visitor": visitor }),
      ...headers,
    },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, error.code ?? "error", error.detail ?? "Error de red");
  }
  return response;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const response = await apiFetch(path, options);
  return (response.status === 204 ? undefined : response.json()) as Promise<T>;
}
