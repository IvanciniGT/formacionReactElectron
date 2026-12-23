// La configuración común a todo el frontal, las reglas de los hooks de React y la frontera
// entre las partes de la consola: la ventana es una página web y no toca ni Electron ni
// Node; eso es del proceso principal, y solo se llega a él por el puente.
import { configuracionEslint } from "@apuestas-deportivas/configuracion-frontal/eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  ...configuracionEslint({ raiz: `${import.meta.dirname}/..` }),
  reactHooks.configs.flat["recommended-latest"],
  {
    files: ["src/ventana/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: ["electron"],
          patterns: [
            {
              group: ["node:*", "**/principal/**", "**/puente/**"],
              message:
                "La ventana no usa Node ni el proceso principal: va por el puente.",
            },
          ],
        },
      ],
    },
  },
  {
    // Las pruebas de la configuración común (tests/**/*.ts) también para las .tsx.
    files: ["tests/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-unsafe-type-assertion": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    // Los guiones de desarrollo y del instalador son de Node: usan process y console.
    files: ["config/dev.mjs", "config/instalador.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
];
