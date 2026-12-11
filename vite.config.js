import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // React, roteador e ícones num pacote estável (cache do navegador sobrevive a deploys).
        manualChunks: (id) => (/node_modules[\\/](react|react-dom|react-router|scheduler|lucide-react)[\\/]/.test(id) ? "base" : undefined),
      },
    },
  },
});
