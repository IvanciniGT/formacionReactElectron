// El instalador de la consola: lo que se lleva a un puesto de sala. Empaqueta lo que deja
// «npm run build» (dist/) junto con Electron en una aplicación que se instala sin Node,
// sin npm y sin el repositorio.
//
//   node config/instalador.mjs               el del sistema en que se lanza
//   node config/instalador.mjs mac win linux los que se pidan
//
// Cada instalador se hace mejor en su sistema: desde macOS salen los tres, pero el de
// Windows y el de Linux se quedan sin probar. Quedan en artifacts/instalador/.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build, Platform } from "electron-builder";

const RAIZ = join(import.meta.dirname, "..");
const PROYECTO = join(RAIZ, "..", "..", "..");

const SISTEMAS = {
  mac: Platform.MAC,
  win: Platform.WINDOWS,
  linux: Platform.LINUX,
};
const DE_ESTA_MAQUINA = { darwin: "mac", win32: "win", linux: "linux" }[
  process.platform
];

const pedidos = process.argv.slice(2);
const sistemas = pedidos.length > 0 ? pedidos : [DE_ESTA_MAQUINA];
const desconocido = sistemas.find((sistema) => !(sistema in SISTEMAS));
if (desconocido !== undefined) {
  console.error(
    `No sé hacer un instalador para «${desconocido}». Valen: mac, win, linux.`,
  );
  process.exit(2);
}

// La versión del instalador es la del componente, la misma que dan sus tags y su
// CHANGELOG (fases/version.sh), no el 0.0.0 del package.json, que no se toca. Donde no
// hay sh (un Windows sin Git Bash), la del package.json: mejor un instalador que ninguno.
function versionDelComponente() {
  const { status, stdout } = spawnSync(
    "sh",
    [join(PROYECTO, "fases", "version.sh"), "-C", RAIZ, "calcular"],
    { encoding: "utf8" },
  );
  const version = (stdout ?? "").trim().split("\n").at(-1) ?? "";
  if (status === 0 && /^\d+\.\d+\.\d+/.test(version)) return version;
  const paquete = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8"));
  return paquete.version;
}

const version = versionDelComponente();
console.log(`Consola de sala ${version}, para: ${sistemas.join(", ")}`);

const hechos = await build({
  projectDir: RAIZ,
  targets: new Map(
    sistemas.flatMap((sistema) => [...SISTEMAS[sistema].createTarget()]),
  ),
  publish: "never",
  config: {
    appId: "es.apuestas-deportivas.consola",
    productName: "Consola de sala",
    // Sin el nombre de npm (@apuestas-deportivas/app-consola), que lleva una barra.
    artifactName: "consola-de-sala-${version}-${os}-${arch}.${ext}",
    directories: { output: "artifacts/instalador" },
    // El nombre también, para que la carpeta de datos del usuario se llame como la
    // aplicación y no como el paquete de npm.
    extraMetadata: { version, productName: "Consola de sala" },
    // Solo lo construido. Los tres trozos de dist/ llevan dentro todo lo que usan (ver
    // vite.principal.config.ts), así que la aplicación instalada no necesita
    // node_modules: no se copia ninguno, ni hay nada nativo que recompilar.
    files: ["dist/**/*", "package.json", "!node_modules"],
    npmRebuild: false,
    asar: true,
    mac: {
      target: "dmg",
      category: "public.app-category.business",
      // Sin firmar: firmar pide un certificado de desarrollador de Apple, que aquí no
      // hay. En el Mac que la construye se abre sin más; en otro, macOS avisa de que no
      // sabe de quién es.
      identity: null,
    },
    win: { target: "nsis" },
    nsis: { oneClick: false, allowToChangeInstallationDirectory: true },
    linux: {
      target: "AppImage",
      category: "Office",
      // Si no, hereda el nombre de npm, y una «@» no vale en el nombre de un ejecutable.
      executableName: "consola-de-sala",
    },
  },
});

console.log("\nInstaladores:");
for (const fichero of hechos) console.log(`  ${fichero}`);
