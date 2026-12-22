// Las páginas y sus direcciones. Con # (createHashRouter): la ventana se sirve desde un
// esquema propio, y allí no hay servidor que sepa de rutas.
import { createHashRouter } from "react-router";
import { Marco } from "./Marco/Marco";
import { PaginaEvento } from "./paginas/Evento/PaginaEvento";
import { PaginaEventos } from "./paginas/Eventos/PaginaEventos";
import { PaginaResguardos } from "./paginas/Resguardos/PaginaResguardos";

export const RUTA_RESGUARDOS = "/resguardos";
export const rutaDeEvento = (eventoId: string) => `/eventos/${eventoId}`;

export const RUTAS = [
  {
    path: "/",
    element: <Marco />,
    children: [
      { index: true, element: <PaginaEventos /> },
      { path: "eventos/:eventoId", element: <PaginaEvento /> },
      { path: "resguardos", element: <PaginaResguardos /> },
    ],
  },
];

// Una función y no una constante: el enrutador guarda dónde está, y cada aplicación que
// se monte (cada prueba) tiene que empezar en el principio.
export const crearEnrutador = () => createHashRouter(RUTAS);
