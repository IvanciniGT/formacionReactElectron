// Las operaciones del catálogo, nombradas con un verbo en infinitivo: solicitarEvento,
// recibirEvento… Quien las emite no sabe quién las atiende (el reducer, los efectos, otro
// slice…). RTK recomienda nombrarlas como hechos en pasado; aquí se sigue la convención del
// curso, la de las operaciones del modelo de estado.
import { createAction } from "@reduxjs/toolkit";
import type {
  CambioEnEvento,
  EventoDetalle,
  FiltroEventos,
  Mercado,
  PaginaEventos,
} from "@apuestas-deportivas/catalogo-servicios-api";

// Cuánto va el reloj del servidor por delante del navegador. En el prepare de las acciones
// que traen datos del servidor, y no en el reducer: el reducer tiene que ser puro, y el
// prepare se ejecuta al despachar, que es justo al recibir. Más tarde ya no valdría: el
// «instante» es de cuando se mandó, no de ahora.
function desfaseReloj(instante: Date): number {
  return instante.getTime() - Date.now();
}

// Las del listado
export const cambiarFiltro = createAction<FiltroEventos>(
  "catalogo/cambiarFiltro",
);
export const solicitarListadoEventos = createAction(
  "catalogo/solicitarListadoEventos",
);
export const recibirListadoEventos = createAction(
  "catalogo/recibirListadoEventos",
  (pagina: Pick<PaginaEventos, "eventos" | "instante">) => ({
    payload: {
      eventos: pagina.eventos,
      desfaseRelojMs: desfaseReloj(pagina.instante),
    },
  }),
);
export const recibirErrorListadoEventos = createAction<string>(
  "catalogo/recibirErrorListadoEventos",
);

// Lo que llega en tiempo real y cambia el estado. «recargar» no está: no cambia nada, sino
// que obliga a volver a pedir el evento, y eso lo hace el efecto.
export type CambioAplicable = Exclude<CambioEnEvento, { tipo: "recargar" }>;

// Las del evento abierto
export const solicitarEvento = createAction<string>("evento/solicitarEvento");
export const recibirEvento = createAction(
  "evento/recibirEvento",
  (detalle: EventoDetalle) => ({
    payload: { detalle, desfaseRelojMs: desfaseReloj(detalle.instante) },
  }),
);
export const recibirErrorEvento = createAction<string>(
  "evento/recibirErrorEvento",
);
export const cerrarEvento = createAction("evento/cerrarEvento");

// Las de su grupo de mercados
export const abrirGrupo = createAction<string>("evento/abrirGrupo");
export const recibirMercados = createAction<readonly Mercado[]>(
  "evento/recibirMercados",
);
export const recibirErrorMercados = createAction<string>(
  "evento/recibirErrorMercados",
);

// Las del tiempo real. terminarEnVivo sin motivo: terminó porque tocaba (el evento ya no
// va a cambiar, o se recarga).
export const iniciarEnVivo = createAction("evento/iniciarEnVivo");
export const terminarEnVivo = createAction<string | undefined>(
  "evento/terminarEnVivo",
);
export const recibirCambio = createAction(
  "evento/recibirCambio",
  (cambio: CambioAplicable) => ({
    payload: { cambio, desfaseRelojMs: desfaseReloj(cambio.instante) },
  }),
);

// Todas las acciones del slice juntas, para consultarlas o tiparlas: AccionCatalogo es
// cualquiera de ellas.
export const accionesCatalogo = {
  cambiarFiltro,
  solicitarListadoEventos,
  recibirListadoEventos,
  recibirErrorListadoEventos,
  solicitarEvento,
  recibirEvento,
  recibirErrorEvento,
  cerrarEvento,
  abrirGrupo,
  recibirMercados,
  recibirErrorMercados,
  iniciarEnVivo,
  terminarEnVivo,
  recibirCambio,
};
export type AccionCatalogo = ReturnType<
  (typeof accionesCatalogo)[keyof typeof accionesCatalogo]
>;
