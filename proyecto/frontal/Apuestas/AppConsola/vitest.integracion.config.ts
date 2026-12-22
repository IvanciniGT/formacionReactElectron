// Las pruebas de integración: el proceso principal con el disco de verdad.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node", include: ["tests/integracion/**/*.test.ts"] },
});
