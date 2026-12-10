// La configuración común a todo el frontal, y una regla propia: esto es solo la máquina,
// la usa quien quiera (un componente de React, un slice, un proceso de Node).
import { configuracionEslint } from "@apuestas-deportivas/configuracion-frontal/eslint";

export default [
  ...configuracionEslint({ raiz: `${import.meta.dirname}/..` }),
  {
    rules: {
      "no-restricted-imports": ["error", { paths: ["react", "react-redux"] }],
    },
  },
];
