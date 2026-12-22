#!/usr/bin/env node
// Las tareas que son iguales en todos los paquetes y no caben en una línea de package.json.
// Se ejecuta desde la carpeta del paquete (lo hace npm run), y las herramientas (tsc, c8,
// mocha) son las del paquete: npm pone sus node_modules/.bin en el PATH.
//
//   configuracion-frontal cobertura   las unitarias compiladas por tsc, medidas con c8
//   configuracion-frontal sonar       el análisis en SonarQube, con la cobertura de antes
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PROPIOS = fileURLToPath(new URL("..", import.meta.url));

// Con shell: en Windows, tsc, c8 y mocha son .cmd, y sin shell no se encuentran.
function ejecutar(orden) {
  const { status } = spawnSync(orden, { shell: true, stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}

const leer = (fichero) => JSON.parse(readFileSync(fichero, "utf8"));

async function cobertura() {
  // Sin limpiar, quedarían compiladas las pruebas que ya no existen, y se ejecutarían.
  rmSync("artifacts/compilado", { recursive: true, force: true });
  ejecutar("tsc -p config/tsconfig.cobertura.json");
  // c8 no sabe extender una configuración de otro paquete (su «extends» es una ruta desde
  // la carpeta de trabajo), así que se juntan aquí: lo común, y encima lo del paquete, que
  // en config/c8rc.json solo dice qué se cubre.
  const c8 = {
    ...leer(join(PROPIOS, "c8.json")),
    ...leer("config/c8rc.json"),
  };
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/c8rc.json", JSON.stringify(c8, null, 2));
  ejecutar(
    `c8 --config artifacts/c8rc.json mocha --config "${join(PROPIOS, "mocharc.cobertura.json")}"`,
  );
}

async function sonar() {
  const { scan } = await import("sonarqube-scanner");
  const paquete = leer("package.json");
  // La clave sale del nombre del paquete, sin el scope: @x/catalogo-api → ivan_catalogo-api.
  const nombre = paquete.name.replace(/^@[^/]+\//, "");
  await scan({
    serverUrl: process.env.SONAR_HOST_URL ?? "https://sonarqube.ivanosuna.com",
    token: process.env.SONAR_TOKEN,
    options: {
      "sonar.projectKey": `ivan_${nombre}`,
      "sonar.projectName": nombre,
      "sonar.projectVersion": paquete.version,
      "sonar.qualitygate.wait": "true",
      "sonar.sourceEncoding": "UTF-8",
      "sonar.sources": "src",
      "sonar.tests": "tests",
      // .tsx: las pruebas de los paquetes de componentes.
      "sonar.test.inclusions":
        "tests/**/*.test.ts,tests/**/*.test.tsx,tests/sistema/**/*.ts",
      "sonar.exclusions": "dist/**,artifacts/**,node_modules/**,**/generado/**",
      // La deja configuracion-frontal cobertura.
      "sonar.javascript.lcov.reportPaths": "artifacts/cobertura/lcov.info",
      // «todo» en castellano no es un TODO: Sonar lee la palabra y pide completar una tarea
      // que no existe. Se ignora la regla, no el comentario.
      "sonar.issue.ignore.multicriteria": "e1,e2",
      "sonar.issue.ignore.multicriteria.e1.ruleKey": "typescript:S1135",
      "sonar.issue.ignore.multicriteria.e1.resourceKey": "**/*.ts",
      // En los modelos, «type Id = string» o «type Cuota = number» no son alias redundantes:
      // son nombres del dominio, con su TSDoc y su límite, y dicen qué es cada campo. Solo
      // ahí: fuera de modelos/, un alias así sí suele sobrar.
      "sonar.issue.ignore.multicriteria.e2.ruleKey": "typescript:S6564",
      "sonar.issue.ignore.multicriteria.e2.resourceKey": "**/modelos/**/*.ts",
    },
  });
}

const TAREAS = { cobertura, sonar };
const tarea = TAREAS[process.argv[2]];
if (!tarea) {
  console.error(
    `Uso: configuracion-frontal <${Object.keys(TAREAS).join(" | ")}>`,
  );
  process.exit(2);
}
await tarea();
