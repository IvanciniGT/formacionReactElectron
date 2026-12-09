// Hace de aplicación: pide el listado al entrar, como haría una aplicación al arrancar (la
// píldora no pide nada), abre eventos y simula los cambios que llegarían por tiempo real,
// que el servicio en memoria no tiene.
import {
  recibirCambio,
  seleccionarCargaCatalogo,
  seleccionarCargaEvento,
  seleccionarCatalogo,
  solicitarEvento,
  solicitarListadoEventos,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import type { EstadoEvento } from "@apuestas-deportivas/catalogo-servicios-api";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

// Los ids que se enseñan: los cuatro del servicio en memoria y uno que no existe.
export const IDS = ["e1", "e2", "e3", "e4", "no-existe"] as const;

// Los cambios de estado que se pueden simular. El aplazamiento con fecha, a una semana
// después de la hora de los datos.
const CAMBIOS: readonly {
  texto: string;
  estado: EstadoEvento;
  nuevoComienzo?: Date;
}[] = [
  { texto: "enJuego", estado: "enJuego" },
  { texto: "aplazado", estado: "aplazado" },
  {
    texto: "aplazado al 18/5",
    estado: "aplazado",
    nuevoComienzo: new Date("2030-05-18T19:00:00Z"),
  },
  { texto: "cancelado", estado: "cancelado" },
];

// El cambio dice la hora del servidor como la diría él: la del navegador corregida con el
// desfase con el que se recibió el evento abierto. Se llama al pulsar, no al pintar.
function horaDelServidor(desfaseMs: number): Date {
  return new Date(Date.now() + desfaseMs);
}

export function usePaginaPildoraEstadoEventoConectada() {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(solicitarListadoEventos());
  }, [dispatch]);
  const abierto = useSelector(
    (estado: EstadoConCatalogo) => seleccionarCatalogo(estado).evento,
  );

  const cambiar = (estado: EstadoEvento, nuevoComienzo: Date | null = null) => {
    if (!abierto.detalle) return;
    dispatch(
      recibirCambio({
        tipo: "estado",
        marca: String(Number(abierto.detalle.marca) + 1),
        instante: horaDelServidor(abierto.desfaseRelojMs),
        estado,
        nuevoComienzo,
      }),
    );
  };

  return {
    pedirListado: () => {
      dispatch(solicitarListadoEventos());
    },
    abrir: (id: string) => {
      dispatch(solicitarEvento(id));
    },
    hayAbierto: abierto.detalle !== undefined,
    cambios: CAMBIOS.map(({ texto, estado, nuevoComienzo = null }) => ({
      texto,
      accion: () => {
        cambiar(estado, nuevoComienzo);
      },
    })),
    abiertoId: abierto.id,
    cargaListado: useSelector(seleccionarCargaCatalogo),
    cargaEvento: useSelector(seleccionarCargaEvento),
  };
}
