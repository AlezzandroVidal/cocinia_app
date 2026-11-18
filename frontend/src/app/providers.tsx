import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AppToaster } from "@/components/feedback/app-toaster";
import { useAuthSync } from "@/lib/auth/use-auth-sync";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

function AuthSync() {
  useAuthSync();
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthSync />
      {children}
      <AppToaster />
    </QueryClientProvider>
  );
}
