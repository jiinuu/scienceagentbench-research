import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: { input: { research: "research.html", traces: "trace-dashboard.html" } },
  },
});
