import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerMocks } from "@techraq-platform/platform";
import { App } from "./App";
import { startAuth } from "./auth/auth";
import { modules } from "./modules";
import "./index.css";

registerMocks(modules.flatMap((m) => m.mocks ?? []));

const session = await startAuth();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App session={session} />
  </StrictMode>,
);
