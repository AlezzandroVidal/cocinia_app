import type { components } from "@/lib/api.types";
import { getSupabase } from "@/lib/supabase";

export type Schemas = components["schemas"];

const API_URL = import.meta.env.VITE_API_URL ?? "";

interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  tableSession?: string;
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
  const { data } = await getSupabase().auth.getSession();
  return data.session?.access_token;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, tableSession, headers, ...init } = options;
  const token = tableSession ? undefined : await staffToken();
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(tableSession && { "X-Table-Session": tableSession }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, error.code ?? "error", error.detail ?? "Error de red");
  }
  return (response.status === 204 ? undefined : response.json()) as Promise<T>;
}
