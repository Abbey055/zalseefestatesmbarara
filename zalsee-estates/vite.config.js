import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { snapshot } from "./src/data/model.js";
import { mount, seed } from "./preview-api.js";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "zalseef-local-preview",
      generateBundle() {
        if (process.env.VITE_ZALSEEF_URL) return;
        this.emitFile({
          type: "asset",
          fileName: "site.json",
          source: JSON.stringify(snapshot(seed())),
        });
      },
      configureServer: mount,
      configurePreviewServer: mount,
    },
  ],
  server: { host: "127.0.0.1", cors: false },
  preview: { host: "127.0.0.1", cors: false },
});
