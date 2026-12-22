// Arranca la ventana. Aquí se decide con qué servicios trabaja la consola: los del
// catálogo y del boleto son los mismos que usa la web (fetch y SignalR contra el backend);
// el de resguardos es el suyo, y va por el puente al proceso principal.
import "@apuestas-deportivas/boleto-componentes/estilos.css";
import "@apuestas-deportivas/catalogo-componentes/estilos.css";
import { crearServicioBoletos } from "@apuestas-deportivas/boleto-servicios-impl";
import { crearServicioEventos } from "@apuestas-deportivas/catalogo-servicios-impl";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App/App";
import { crearConfiguracion } from "./configuracion";
import "./estilos.css";
import { ServicioResguardosPuente } from "./servicios/servicio-resguardos-puente";

const raiz = document.getElementById("raiz");
if (!raiz) throw new Error("Falta el <div id='raiz'> en index.html");

const puente = window.consola;
if (puente === undefined) {
  // Abierta en un navegador: es una página web, pero sin puesto detrás no es la consola.
  raiz.textContent =
    "Esta página es la ventana de la consola de sala: solo funciona dentro de ella.";
} else {
  const configuracion = crearConfiguracion(puente.urlBackend);
  createRoot(raiz).render(
    <StrictMode>
      <App
        servicios={{
          eventos: crearServicioEventos(configuracion.eventos),
          boletos: crearServicioBoletos(configuracion.boletos),
          resguardos: new ServicioResguardosPuente(puente),
        }}
      />
    </StrictMode>,
  );
}
