// La configuración común a todo el frontal, y una regla propia: este paquete lo comparten
// la consola de Electron y cualquier otra aplicación, así que nada de React ni de Electron.
import { configuracionEslint } from "@apuestas-deportivas/configuracion-frontal/eslint";

export default [
  ...configuracionEslint({ raiz: `${import.meta.dirname}/..` }),
  {
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: ["react", "react-redux", "electron"] },
      ],
    },
  },
];
