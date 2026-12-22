// El proceso principal: Node, no un navegador. Se empaqueta en un solo fichero ESM con
// todo dentro menos Electron, que lo pone él al ejecutarse: así la consola construida no
// necesita node_modules.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    ssr: "src/principal/principal.ts",
    outDir: "dist/principal",
    target: "node24",
    rolldownOptions: { output: { entryFileNames: "principal.js" } },
  },
  ssr: { noExternal: true, external: ["electron"] },
});
