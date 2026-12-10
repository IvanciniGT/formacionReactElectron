// Cómo se lee el estado del catálogo. Reciben el estado entero del store en que esté
// inyectado, pero solo saben de su clave.
import { createSelector } from "@reduxjs/toolkit";
import type {
  Evento,
  GrupoMercados,
  Mercado,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { inicialCatalogo, type EstadoConCatalogo } from "./estado.js";

// La parte del catálogo. Sin inyectar todavía, se lee como recién creada: lo mismo que hacen
// los slices de RTK inyectados con combineSlices.
export const seleccionarCatalogo = (estado: EstadoConCatalogo) =>
  estado.catalogo ?? inicialCatalogo;

// Del listado
export const seleccionarEventos = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).listado.eventos;
export const seleccionarCargaCatalogo = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).listado.carga;
export const seleccionarErrorCatalogo = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).listado.error;

// Del evento abierto

// Siempre la misma lista vacía: un [] nuevo en cada llamada haría que el componente que lo
// lee se volviera a pintar con cualquier acción.
const SIN_GRUPOS: readonly GrupoMercados[] = [];

export const seleccionarEvento = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.detalle;
export const seleccionarCargaEvento = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.carga;
export const seleccionarGrupos = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.detalle?.grupos ?? SIN_GRUPOS;
export const seleccionarMercados = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.mercados;
export const seleccionarEnVivo = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.enVivo;

// Un evento por su id, esté donde esté: el abierto si es ese, que es el que se mantiene al
// día en tiempo real; si no, el del listado. undefined si no está en ninguno. Devuelven lo
// que hay en el store, sin crear nada: así se pueden usar en useSelector sin memorizar.
export const seleccionarEventoPorId = (
  estado: EstadoConCatalogo,
  id: string,
): Evento | undefined => {
  const { evento, listado } = seleccionarCatalogo(estado);
  return evento.detalle?.id === id
    ? evento.detalle
    : listado.eventos.find((e) => e.id === id);
};

// Un mercado por su id, esté donde esté: primero en el evento abierto (su mercado principal
// y los del grupo abierto), que son los que se mantienen al día en tiempo real; si no, el
// mercado principal de algún evento del listado. undefined si no está en ninguno.
export const seleccionarMercadoPorId = (
  estado: EstadoConCatalogo,
  id: string,
): Mercado | undefined => {
  const { evento, listado } = seleccionarCatalogo(estado);
  const enPantalla = [evento.detalle?.mercadoPrincipal, ...evento.mercados];
  const delListado = listado.eventos.map((e) => e.mercadoPrincipal);
  return [...enPantalla, ...delListado].find((m) => m?.id === id) ?? undefined;
};

// El desfase del reloj con el que se recibió ese evento (ver EstadoListado.desfaseRelojMs).
export const seleccionarDesfaseRelojPorId = (
  estado: EstadoConCatalogo,
  id: string,
): number => {
  const { evento, listado } = seleccionarCatalogo(estado);
  return evento.detalle?.id === id
    ? evento.desfaseRelojMs
    : listado.desfaseRelojMs;
};

// Si se está trayendo algo del servicio (el listado o un evento): mientras tanto, que un
// evento no esté todavía no quiere decir que no exista.
export const seleccionarCargandoEventos = (estado: EstadoConCatalogo) => {
  const { evento, listado } = seleccionarCatalogo(estado);
  return listado.carga === "cargando" || evento.carga === "cargando";
};

// Si todavía no se puede saber si un evento existe: se está trayendo algo, o aún no se ha
// pedido nada (quien lo va a pedir no ha tenido ocasión). Decir «no disponible» ahí sería
// un parpadeo falso.
export const seleccionarEventosPorSaber = (estado: EstadoConCatalogo) => {
  const { evento, listado } = seleccionarCatalogo(estado);
  const nadaPedido =
    listado.carga === "inactivo" && evento.carga === "inactivo";
  return seleccionarCargandoEventos(estado) || nadaPedido;
};

// Lo mismo para un mercado, que además puede estar llegando con los de su grupo.
export const seleccionarMercadosPorSaber = (estado: EstadoConCatalogo) =>
  seleccionarEventosPorSaber(estado) ||
  seleccionarCatalogo(estado).evento.cargaMercados === "cargando";

// El nombre del partido de un mercado: el del evento abierto si es suyo (su mercado
// principal, o uno de los del grupo que se ve), o el del listado que lo tenga como mercado
// principal. null si ninguno lo tiene.
export const seleccionarNombreEventoDeMercado = (
  estado: EstadoConCatalogo,
  mercadoId: string,
): string | null => {
  const { evento, listado } = seleccionarCatalogo(estado);
  const delAbierto =
    evento.detalle?.mercadoPrincipal?.id === mercadoId ||
    evento.mercados.some((m) => m.id === mercadoId);
  if (evento.detalle && delAbierto) return evento.detalle.nombre;
  return (
    listado.eventos.find((e) => e.mercadoPrincipal?.id === mercadoId)?.nombre ??
    null
  );
};

// Derivado y memorizado: solo da una lista nueva si cambian los mercados.
export const seleccionarMercadosConApuestas = createSelector(
  [seleccionarMercados],
  (mercados) => mercados.filter((m) => m.seAdmitenApuestas),
);
