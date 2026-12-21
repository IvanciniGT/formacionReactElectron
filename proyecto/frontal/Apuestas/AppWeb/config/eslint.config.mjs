// La configuración común a todo el frontal, más las reglas de los hooks de React.
import { configuracionEslint } from "@apuestas-deportivas/configuracion-frontal/eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  ...configuracionEslint({ raiz: `${import.meta.dirname}/..` }),
  reactHooks.configs.flat["recommended-latest"],
];
