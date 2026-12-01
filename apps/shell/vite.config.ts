import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { techraqSources } from "@techraq/ui-react/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [
      react(),
      // Generate CSS only for the @techraq/ui-react components the shell and the module packages use.
      techraqSources({ dirs: [".", "../../packages"] }),
      tailwindcss(),
    ],
    resolve: { dedupe: ["react", "react-dom", "react-router", "@tanstack/react-query"] },
    server: {
      port: 5173,
      // In development the browser calls /api on this server, which forwards to the API repository's host.
      proxy: { "/api": { target: env.VITE_API_PROXY_TARGET || "https://localhost:7180", changeOrigin: true, secure: false } },
    },
    build: { outDir: "dist", emptyOutDir: true },
  };
});
