"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { MiroScenarioProvider } from "@/lib/scenario/kans377-scenario";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <MiroScenarioProvider>{children}</MiroScenarioProvider>
    </QueryClientProvider>
  );
}
