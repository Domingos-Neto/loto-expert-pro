import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// O app é publicado no GitHub Pages em https://domingos-neto.github.io/loto-expert-pro/
// (se um dia ganhar domínio próprio, troque a base para "/").
// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/loto-expert-pro/" : "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
