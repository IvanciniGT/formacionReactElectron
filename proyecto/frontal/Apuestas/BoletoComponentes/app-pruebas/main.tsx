// Arranca la app de pruebas, en StrictMode como las aplicaciones de verdad. Dos páginas:
// la conectada (mercados y panel, con el store) y, en /#suelto, el boleto solo.
import "@apuestas-deportivas/catalogo-componentes/estilos.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { crearStoreDePrueba } from "../dobles/store-de-prueba";
import "./estilos.css";
import { PaginaBoleto } from "./paginas/Boleto/PaginaBoleto";
import { PaginaConectado } from "./paginas/Conectado/PaginaConectado";

const raiz = document.getElementById("raiz");
if (!raiz) throw new Error("Falta el <div id='raiz'> en index.html");

const store = crearStoreDePrueba();

createRoot(raiz).render(
  <StrictMode>
    {window.location.hash === "#suelto" ? (
      <PaginaBoleto />
    ) : (
      <Provider store={store}>
        <PaginaConectado />
      </Provider>
    )}
  </StrictMode>,
);
