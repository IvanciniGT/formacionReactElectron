// Une los dos slices: del «catalogo» sale el mercado (y de qué partido es), y del «boleto»,
// lo que el jugador tiene elegido y apostado. Al elegir, hace la línea del boleto con lo
// que el catálogo sabe en ese momento.
import {
  elegirSeleccion,
  quitarSeleccion,
  seleccionarApostadas,
  seleccionarElegidas,
} from "@apuestas-deportivas/boleto-estado";
import {
  seleccionarCatalogo,
  seleccionarMercadoPorId,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { useDispatch, useSelector } from "react-redux";

// El nombre del partido de un mercado: el del evento abierto si es suyo, o el del listado
// que lo tenga como mercado principal.
export function seleccionarNombreEventoDeMercado(
  estado: EstadoConCatalogo,
  mercadoId: string,
): string | null {
  const { evento, listado } = seleccionarCatalogo(estado);
  const delAbierto =
    evento.detalle?.mercadoPrincipal?.id === mercadoId ||
    evento.mercados.some((m) => m.id === mercadoId);
  if (evento.detalle && delAbierto) return evento.detalle.nombre;
  return (
    listado.eventos.find((e) => e.mercadoPrincipal?.id === mercadoId)?.nombre ??
    null
  );
}

export function useTarjetaMercadoConBoleto(mercadoId: string) {
  const dispatch = useDispatch();
  const elegidas = useSelector(seleccionarElegidas);
  const apostadas = useSelector(seleccionarApostadas);
  const mercado = useSelector((estado: EstadoConCatalogo) =>
    seleccionarMercadoPorId(estado, mercadoId),
  );
  const evento = useSelector((estado: EstadoConCatalogo) =>
    seleccionarNombreEventoDeMercado(estado, mercadoId),
  );

  return {
    elegidas,
    apostadas,
    onElegir: (seleccionId: string) => {
      const seleccion = mercado?.selecciones.find((s) => s.id === seleccionId);
      // La tarjeta solo deja pulsar selecciones del mercado que está pintando.
      if (!mercado || !seleccion) return;
      dispatch(
        elegirSeleccion({
          seleccionId,
          mercadoId,
          // Con el mercado delante: «Sí» a secas no dice nada en el boleto.
          descripcion: `${mercado.descripcion} · ${seleccion.descripcion}`,
          evento: evento ?? "",
          cuota: seleccion.cuota,
        }),
      );
    },
    onQuitar: (seleccionId: string) => {
      dispatch(quitarSeleccion(seleccionId));
    },
  };
}
