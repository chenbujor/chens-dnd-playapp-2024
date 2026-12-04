import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  base: "./",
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
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("node_modules")) {
            if (id.includes("lucide-react")) return "vendor-icons";
            if (id.includes("@radix-ui")) return "vendor-radix";
            return "vendor";
          }
          if (id.includes("spellsSeedPart")) return "seed-spells";
          if (id.includes("classesSeedPart")) return "seed-classes";
          if (
            id.includes("featsSeed") ||
            id.includes("featureOptionsSeed") ||
            id.includes("src/lib/srd") ||
            id.includes("src\\lib\\srd")
          ) {
            return "seed-rules";
          }
          return undefined;
        },
      },
    },
  },
}));
