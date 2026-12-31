import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./i18n";
import "./styles/index.css";
import { App } from "./App";
import { ApiError } from "./lib/api";
import { initMonitoring } from "./lib/monitoring";
import { ThemeProvider } from "./theme/ThemeProvider";

// Registro de errores opcional: solo se activa si la variable VITE_SENTRY_DSN está definida.
initMonitoring(
  (import.meta.env as { VITE_SENTRY_DSN?: string }).VITE_SENTRY_DSN,
  import.meta.env.MODE,
);

const root = document.getElementById("root");
if (!root) throw new Error("No se encontró el elemento #root");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // No reintentar errores de cliente (4xx): solo fallos de red o del servidor.
      retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
    },
  },
});

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
