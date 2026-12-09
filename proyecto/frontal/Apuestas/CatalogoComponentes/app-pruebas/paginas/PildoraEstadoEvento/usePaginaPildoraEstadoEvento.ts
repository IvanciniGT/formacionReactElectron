// La página de la píldora: los casos de prueba, y un laboratorio en el que la página hace
// de backend y manda cambios a una píldora.
import type { EstadoEvento } from "@apuestas-deportivas/catalogo-servicios-api";
import { useState } from "react";
import { crearCasosPildora } from "../../../dobles/PildoraEstadoEvento/casos";

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

export const ESTADOS_EVENTO: readonly (EstadoEvento | "noEncontrado")[] = [
  "programado",
  "enJuego",
  "interrumpido",
  "finalizado",
  "aplazado",
  "cancelado",
  "noEncontrado",
];

export const COMIENZOS = [
  { nombre: "dentro de 8 h", desdeAhoraMs: 8 * HORA },
  { nombre: "dentro de 6 h y 1 min", desdeAhoraMs: 6 * HORA + MINUTO },
  { nombre: "dentro de 61 min", desdeAhoraMs: 61 * MINUTO },
  { nombre: "dentro de 1 min", desdeAhoraMs: MINUTO },
  { nombre: "dentro de 40 s", desdeAhoraMs: 40 * 1000 },
  { nombre: "hace 3 min", desdeAhoraMs: -3 * MINUTO },
] as const;

export const DESFASES = [
  { nombre: "En hora", ms: 0 },
  { nombre: "Servidor 10 min por delante", ms: 10 * MINUTO },
  { nombre: "Servidor 10 min por detrás", ms: -10 * MINUTO },
] as const;

// Lo que «manda el backend» al laboratorio.
interface Envio {
  estado: (typeof ESTADOS_EVENTO)[number];
  comienzo: Date;
  nuevoComienzo: Date | null;
  desfaseMs: number;
}

export function usePaginaPildoraEstadoEvento() {
  const [casos] = useState(() => crearCasosPildora(new Date()));
  const [envio, setEnvio] = useState<Envio>(() => ({
    estado: "programado",
    comienzo: new Date(Date.now() + MINUTO),
    nuevoComienzo: null,
    desfaseMs: 0,
  }));
  // Cambiar la key es otra píldora: desmonta la que hay (DESTRUIDO) y monta una nueva.
  const [montaje, setMontaje] = useState(0);

  const mandar = (cambios: Partial<Envio>) => {
    setEnvio((anterior) => ({ ...anterior, ...cambios }));
  };

  return {
    casos,
    envio,
    montaje,
    mandarEstado: (estado: Envio["estado"]) => {
      mandar({ estado });
    },
    mandarComienzo: (desdeAhoraMs: number) => {
      mandar({ comienzo: new Date(Date.now() + desdeAhoraMs) });
    },
    alternarFechaNueva: () => {
      mandar({
        nuevoComienzo:
          envio.nuevoComienzo === null
            ? new Date(Date.now() + 2 * 24 * HORA)
            : null,
      });
    },
    cambiarDesfase: (desfaseMs: number) => {
      mandar({ desfaseMs });
    },
    volverAMontar: () => {
      setMontaje((n) => n + 1);
    },
  };
}
