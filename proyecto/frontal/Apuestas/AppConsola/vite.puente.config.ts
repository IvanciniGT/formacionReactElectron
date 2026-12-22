// El puente (el «preload»): lo único que corre dentro de la ventana con algo más que una
// página web. Como la ventana está aislada (sandbox), Electron lo carga como CommonJS y
// sin poder importar más que «electron»: un solo fichero .cjs con todo dentro.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/puente/puente.ts",
      formats: ["cjs"],
      fileName: () => "puente.cjs",
    },
    outDir: "dist/puente",
    rolldownOptions: { external: ["electron"] },
  },
});
