// Arranca la aplicación, en StrictMode. Los estilos de las librerías se importan una vez,
// aquí: cada una trae los suyos en un fichero.
import "@apuestas-deportivas/boleto-componentes/estilos.css";
import "@apuestas-deportivas/catalogo-componentes/estilos.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App/App";
import "./estilos.css";

const raiz = document.getElementById("raiz");
if (!raiz) throw new Error("Falta el <div id='raiz'> en index.html");

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
