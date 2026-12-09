// La píldora de un evento del store, por su id: la misma PildoraEstadoEvento, con las props
// sacadas del slice «catalogo». Necesita un <Provider> de react-redux con ese slice
// inyectado.
//
// El contrato:
//   nombre   <PildoraEstadoEventoConectada>
//   entradas eventoId
//   salidas  ninguna todavía: solo informa
//
// Mientras no se sabe si el evento existe (cargando, o sin pedir), no pinta nada; si se sabe
// que no está, «No disponible».
import { PildoraEstadoEvento } from "../PildoraEstadoEvento/PildoraEstadoEvento";
import { usePildoraEstadoEventoConectada } from "./usePildoraEstadoEventoConectada";

export interface PropsPildoraEstadoEventoConectada {
  eventoId: string;
}

export function PildoraEstadoEventoConectada({
  eventoId,
}: PropsPildoraEstadoEventoConectada) {
  const props = usePildoraEstadoEventoConectada(eventoId);
  return props === null ? null : <PildoraEstadoEvento {...props} />;
}
