import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { App } from "./App";
import { queryClient } from "./queryClient";
// Barcha uslublar shu fayl orqali ulanadi (ichida eski styles.css ham bor).
import "./tailwind.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Provider — ichidagi barcha komponentlarga bitta keshni (queryClient) beradi. */}
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
