"use client";
import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { makeQueryClient } from "@/lib/query-client";
import { RepProvider } from "@/lib/rep-context";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <RepProvider>{children}</RepProvider>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}
