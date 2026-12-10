// La píldora, enganchada al slice «catalogo»: busca el evento por su id donde esté (el
// abierto, que es el que llega al día en tiempo real, o el del listado) y saca de él lo que
// la píldora necesita, con el desfase de reloj con el que se recibió.
//
// No pide nada ni se suscribe a nada: eso lo hace quien tiene el listado o el evento abierto.
// Si los datos cambian en el store, la píldora cambia con ellos.
import {
  seleccionarDesfaseRelojPorId,
  seleccionarEventoPorId,
  seleccionarEventosPorSaber,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { useSelector } from "react-redux";
import type { PropsPildoraEstadoEvento } from "../PildoraEstadoEvento/PildoraEstadoEvento";

// null: todavía no se sabe si el evento existe, y no hay nada que pintar.
export function usePildoraEstadoEventoConectada(
  eventoId: string,
): PropsPildoraEstadoEvento | null {
  const evento = useSelector((estado: EstadoConCatalogo) =>
    seleccionarEventoPorId(estado, eventoId),
  );
  const desfaseMs = useSelector((estado: EstadoConCatalogo) =>
    seleccionarDesfaseRelojPorId(estado, eventoId),
  );
  // Mientras se carga, o sin nada pedido, que no esté no dice nada todavía.
  const porSaber = useSelector(seleccionarEventosPorSaber);

  if (evento)
    return {
      estado: evento.estado,
      comienzo: evento.comienzo,
      nuevoComienzo: evento.nuevoComienzo,
      desfaseMs,
    };
  return porSaber ? null : { estado: "noEncontrado" };
}
