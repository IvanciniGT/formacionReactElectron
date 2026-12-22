// El puente (el «preload» de Electron): corre dentro de la ventana, antes que la página,
// y es el único sitio desde el que se puede hablar con el proceso principal. Le deja a la
// página un objeto, window.consola, con las funciones del contrato y nada más: la página
// no recibe ipcRenderer, ni puede elegir canal, ni ve nada de Node.
import { contextBridge, ipcRenderer } from "electron";
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import {
  ARGUMENTO_URL_BACKEND,
  CANALES,
  NOMBRE_PUENTE,
  type PuenteConsola,
} from "../contrato/puente.js";

const urlBackend =
  process.argv
    .find((argumento) => argumento.startsWith(ARGUMENTO_URL_BACKEND))
    ?.slice(ARGUMENTO_URL_BACKEND.length) ?? "";

const puente: PuenteConsola = {
  urlBackend,
  consultarDispositivo: () => ipcRenderer.invoke(CANALES.consultarDispositivo),
  emitirResguardo: (resguardo: Resguardo) =>
    ipcRenderer.invoke(CANALES.emitirResguardo, resguardo),
};

contextBridge.exposeInMainWorld(NOMBRE_PUENTE, puente);
