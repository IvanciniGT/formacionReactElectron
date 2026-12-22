// Las pruebas de sistema: la consola construida, arrancada con Playwright, contra el
// backend de verdad. Una detrás de otra y con tiempo: cada una abre una aplicación.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/sistema/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
