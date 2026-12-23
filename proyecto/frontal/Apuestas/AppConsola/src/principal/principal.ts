// El proceso principal: lo que arranca al abrir la consola. Aquí solo se junta todo; lo
// que tiene algo que decidir está en ficheros que no necesitan Electron para probarse.
//
//   1. lee la configuración del puesto
//   2. monta el servicio de resguardos con la impresora y el disco que toquen
//   3. registra lo que contesta a la ventana
//   4. sirve la ventana por su esquema (consola://app) y la abre
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { app, dialog, ipcMain, net, protocol } from "electron";
import { registrarCanales } from "./canales.js";
import {
  leerConfiguracion,
  type ConfiguracionConsola,
} from "./configuracion.js";
import { ArchivoEnDisco } from "./resguardos/archivo-en-disco.js";
import type { Impresora } from "./resguardos/dispositivos.js";
import { ImpresoraDelSistema } from "./resguardos/impresora-del-sistema.js";
import { ImpresoraPdf } from "./resguardos/impresora-pdf.js";
import { ServicioResguardosLocal } from "./resguardos/servicio-resguardos-local.js";
import {
  esDelOrigen,
  ESQUEMA,
  ficheroDeLaVentana,
  ORIGEN_VENTANA,
  politicaDeContenido,
} from "./seguridad.js";
import { abrirVentana } from "./ventana.js";

// Este fichero acaba en dist/principal/principal.js: al lado están la ventana y el puente.
const DIST = join(import.meta.dirname, "..");
const CARPETA_VENTANA = join(DIST, "ventana");
const FICHERO_PUENTE = join(DIST, "puente", "puente.cjs");

// Antes de que la aplicación esté lista: el esquema de la ventana es como http (tiene
// origen, puede hacer fetch y le aplican CORS y la política de contenido).
protocol.registerSchemesAsPrivileged([
  {
    scheme: ESQUEMA,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function crearImpresora(configuracion: ConfiguracionConsola): Impresora {
  return configuracion.impresora === "sistema"
    ? new ImpresoraDelSistema(configuracion.nombreImpresora)
    : new ImpresoraPdf(join(configuracion.carpetaDeCopias, "impresos"));
}

function servirLaVentana(configuracion: ConfiguracionConsola): void {
  const politica = politicaDeContenido(configuracion.urlBackend);
  protocol.handle(ESQUEMA, async (peticion) => {
    const fichero = ficheroDeLaVentana(peticion.url, CARPETA_VENTANA);
    if (fichero === null) return new Response("No encontrado", { status: 404 });
    const respuesta = await net.fetch(pathToFileURL(fichero).toString());
    const cabeceras = new Headers(respuesta.headers);
    cabeceras.set("Content-Security-Policy", politica);
    return new Response(respuesta.body, {
      status: respuesta.status,
      headers: cabeceras,
    });
  });
}// consola://index.html -> CARPETA_VENTANA/index.html

async function arrancar(): Promise<void> {
  await app.whenReady();
  const configuracion = leerConfiguracion(
    process.env,
    app.getPath("documents"),
  );
  // En desarrollo la ventana la sirve vite, y es de su origen.
  const origen = configuracion.urlVentana ?? ORIGEN_VENTANA;

  registrarCanales(
    ipcMain,
    new ServicioResguardosLocal(
      crearImpresora(configuracion),
      new ArchivoEnDisco(configuracion.carpetaDeCopias),
    ),
    (direccion) => esDelOrigen(direccion, origen),
  );
  
  if (configuracion.urlVentana === null) servirLaVentana(configuracion);

  await abrirVentana({
    origen,
    ficheroDelPuente: FICHERO_PUENTE,
    urlBackend: configuracion.urlBackend,
  });
}

// Un puesto, una ventana: al cerrarla se acaba la aplicación, también en macOS.
app.on("window-all-closed", () => {
  app.quit();
});

// Con .catch y no con un await suelto, aunque sea un módulo: Electron no da la aplicación
// por lista hasta que este fichero termina de cargarse, y un await aquí esperaría a que
// estuviera lista. No arrancaría nunca (lo detectan las pruebas de sistema).
arrancar().catch((error: unknown) => {
  // Una configuración mal puesta se le cuenta a quien abre la consola, no a un registro.
  dialog.showErrorBox(
    "La consola no puede arrancar",
    error instanceof Error ? error.message : String(error),
  );
  app.exit(1);
});
