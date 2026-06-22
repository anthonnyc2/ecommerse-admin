import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  // Cargamos las variables de .env.test explícitamente
  const env = loadEnv(mode, process.cwd(), "");

  // Las inyectamos en process.env para que SupabaseClient las vea
  process.env = { ...process.env, ...env };

  return {
    plugins: [react()],
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: "./src/test/setup.ts",
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      // Configuración específica para Integración
      include: ["**/*.integration.test.ts"],
      exclude: ["**/.claude/**", "**/node_modules/**"],
      testTimeout: 20000,
      env: {
        NODE_ENV: "test",
      },
      coverage: {
        provider: "v8",
        reporter: ["text", "json", "html"],
        include: ["src/core/**", "src/infrastructure/**"],
        exclude: ["src/test/**", "**/*.test.ts", "src/infrastructure/supabase/types.ts"],
      },
    },
  };
});
