import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // En desarrollo, /api va al servidor: la cookie de sesión es de primera parte.
    proxy: {
      "/api": { target: "http://localhost:4000", changeOrigin: false },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/**/*.test.{ts,tsx}", "src/**/*.d.ts", "src/**/fixtures.ts"],
      // Umbral del 80% sobre la lógica (lib y features). Las páginas se cubren con pruebas de flujo.
      thresholds: {
        "src/lib/**": { lines: 80, functions: 80, branches: 75, statements: 80 },
        "src/features/**": { lines: 80, functions: 80, branches: 75, statements: 80 },
      },
    },
  },
});
