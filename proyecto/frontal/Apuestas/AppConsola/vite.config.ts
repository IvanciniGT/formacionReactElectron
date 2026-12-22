// La ventana (la parte web de la consola): vite la sirve en desarrollo y la construye en
// dist/ventana. Y las pruebas unitarias de todo el paquete (vitest), en dos proyectos
// porque corren en sitios distintos: el proceso principal en Node, la ventana en un DOM.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Rutas relativas: la ventana construida no se sirve desde la raíz de ningún servidor.
  base: "./",
  build: { outDir: "dist/ventana" },
  server: {
    host: "127.0.0.1",
    // Otro que el de la aplicación web: se pueden tener las dos en desarrollo a la vez.
    port: 5174,
    strictPort: true,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "principal",
          environment: "node",
          include: ["tests/unitarias/principal/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "ventana",
          environment: "jsdom",
          setupFiles: ["tests/preparacion.ts"],
          include: ["tests/unitarias/ventana/**/*.test.{ts,tsx}"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Lo que solo existe dentro de Electron: arrancar la aplicación, abrir ventanas y
      // el puente. No tiene lógica que probar suelta (la que había se ha sacado a
      // funciones que sí se prueban) y lo cubren las pruebas de sistema, que arrancan la
      // consola de verdad.
      exclude: [
        "src/principal/principal.ts",
        "src/principal/ventana.ts",
        "src/principal/resguardos/pagina-oculta.ts",
        "src/principal/resguardos/impresora-del-sistema.ts",
        "src/principal/resguardos/impresora-pdf.ts",
        "src/puente/puente.ts",
        "src/ventana/main.tsx",
        "src/**/*.d.ts",
      ],
      reportsDirectory: "artifacts/cobertura",
      reporter: ["text", "html", "cobertura", "lcov"],
      thresholds: { lines: 90, branches: 90, functions: 90, statements: 90 },
    },
  },
});
