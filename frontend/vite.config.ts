import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Go server owns /api in production. During development Vite proxies the
// same paths so cookies, SameSite and the API contract behave identically.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8090",
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
