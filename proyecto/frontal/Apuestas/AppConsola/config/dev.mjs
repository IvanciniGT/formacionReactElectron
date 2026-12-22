// Desarrollo: la ventana servida por vite, con recarga al guardar, dentro de Electron. El
// proceso principal y el puente se construyen antes: si se tocan, hay que volver a lanzar.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "vite";

for (const configuracion of [
  "vite.principal.config.ts",
  "vite.puente.config.ts",
]) {
  const { status } = spawnSync(`vite build --config ${configuracion}`, {
    shell: true,
    stdio: "inherit",
  });
  if (status !== 0) process.exit(status ?? 1);
}

const servidor = await createServer();
await servidor.listen();
const url = servidor.resolvedUrls?.local[0] ?? "http://127.0.0.1:5174/";
console.log(`La ventana, en ${url}`);

const consola = spawn("electron .", {
  shell: true,
  stdio: "inherit",
  env: { ...process.env, CONSOLA_URL_VENTANA: url },
});
consola.on("exit", (codigo) => {
  void servidor.close().then(() => process.exit(codigo ?? 0));
});
