// Las páginas y sus direcciones. Con # (createHashRouter): la aplicación se puede servir
// desde cualquier sitio sin que el servidor tenga que saber de rutas.
import { createHashRouter } from "react-router";
import { Marco } from "./Marco/Marco";
import { PaginaEvento } from "./paginas/Evento/PaginaEvento";
import { PaginaEventos } from "./paginas/Eventos/PaginaEventos";
import { PaginaMisApuestas } from "./paginas/MisApuestas/PaginaMisApuestas";

export const RUTA_APUESTAS = "/apuestas";
export const rutaDeEvento = (eventoId: string) => `/eventos/${eventoId}`;

export const enrutador = createHashRouter([
  {
    path: "/",
    element: <Marco />,
    children: [
      { index: true, element: <PaginaEventos /> },
      { path: "eventos/:eventoId", element: <PaginaEvento /> },
      { path: "apuestas", element: <PaginaMisApuestas /> },
    ],
  },
]);
