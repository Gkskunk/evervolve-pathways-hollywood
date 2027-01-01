import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  envDir:false,
  plugins:[react()],
  css:{postcss:{plugins:[]}},
  root:path.resolve(import.meta.dirname,"client"),
  resolve:{alias:{"@shared":path.resolve(import.meta.dirname,"shared")}},
  build:{modulePreload:{polyfill:false},outDir:path.resolve(import.meta.dirname,"dist/public"),emptyOutDir:true}
});
