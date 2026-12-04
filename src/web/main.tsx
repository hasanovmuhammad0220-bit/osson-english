import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// Barcha uslublar shu fayl orqali ulanadi (ichida eski styles.css ham bor).
import "./tailwind.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
