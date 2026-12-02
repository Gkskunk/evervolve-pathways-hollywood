import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {fileURLToPath} from "node:url";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: local("./client"), plugins: [react()],
  resolve: {alias: {"@":local("./client/src"), "@shared":local("./shared")}},
  build: {outDir:local("./dist/protected-demo"), emptyOutDir:true},
});
