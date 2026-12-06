import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { recapPlugin } from "./server/recap-api.mjs";
export default defineConfig(({ mode }) => ({
  root: "site",
  plugins: [
    react(),
    recapPlugin({ ...loadEnv(mode, process.cwd(), ""), ...process.env }),
  ],
  server: { host: "localhost", port: 3000, strictPort: true },
  preview: { host: "localhost", port: 3000, strictPort: true },
  build: { outDir: "dist", emptyOutDir: true },
}));
