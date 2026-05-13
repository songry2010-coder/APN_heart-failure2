import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

/** Set `VITE_BASE=/your-repo-name/` in `.env.production` or in the shell for GitHub Project Pages. */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    base: env.VITE_BASE || "./",
  };
});
