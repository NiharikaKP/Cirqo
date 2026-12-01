import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // strictPort: the server only allows http://localhost:5173, so never switch port silently.
  server: { port: 5173, strictPort: true },
});
