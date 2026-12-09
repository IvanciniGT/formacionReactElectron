import { HORA_DATOS_DE_PRUEBA } from "@apuestas-deportivas/catalogo-servicios-api-pruebas";
import { parseArgs } from "node:util";
import { arrancarBackendFake } from "./index.js";

// npm start -- --puerto 5080 --mover-cada-ms 2000 --ahora 2030-05-11T18:00:00Z
//
// --ahora es la hora a la que arranca el reloj del servidor, que desde ahí avanza. Por
// defecto, la de los datos de ejemplo (que son de mayo de 2030): con la hora de la
// máquina, el listado (del último mes al próximo) saldría vacío. Que el reloj del servidor
// no sea el del navegador es justo lo que el frontal tiene que aguantar.
const { values } = parseArgs({
  options: {
    puerto: { type: "string", default: "5080" },
    "mover-cada-ms": { type: "string", default: "3000" },
    ahora: { type: "string", default: HORA_DATOS_DE_PRUEBA.toISOString() },
  },
});

const inicio = new Date(values.ahora).getTime();
const arranque = Date.now();
const backend = await arrancarBackendFake({
  puerto: Number(values.puerto),
  moverCuotasCadaMs: Number(values["mover-cada-ms"]),
  reloj: () => new Date(inicio + (Date.now() - arranque)),
});

console.log(`Backend fake del catálogo en ${backend.url}`);
console.log(`  REST:      ${backend.url}/v1/eventos`);
console.log(`  SignalR:   ${backend.url}/v1/hubs/catalogo`);
console.log(`  Reloj del servidor desde ${values.ahora}.`);
console.log(
  `  Las cuotas se mueven cada ${values["mover-cada-ms"]} ms. Ctrl+C para parar.`,
);

process.on("SIGINT", () => {
  void backend.parar().then(() => process.exit(0));
});
