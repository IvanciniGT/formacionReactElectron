// La lógica de la página: hace de «quien lleva las selecciones». Unas cuantas de ejemplo
// que se eligen y se quitan, y lo último que el boleto ha validado.
import {
  IMPORTE_INICIAL,
  importeVecino,
  type ApuestaGuardada,
  type ApuestaValidada,
  type LineaBoleto,
} from "@apuestas-deportivas/boleto-estado";
import { useState } from "react";

// Dos del mismo mercado (las dos primeras), para ver el paso a apuestas sueltas.
export const SELECCIONES: readonly LineaBoleto[] = [
  {
    seleccionId: "rm-1",
    mercadoId: "rm-betis-1x2",
    descripcion: "Real Madrid",
    evento: "Real Madrid – Betis",
    cuota: 1.85,
  },
  {
    seleccionId: "rm-x",
    mercadoId: "rm-betis-1x2",
    descripcion: "Empate",
    evento: "Real Madrid – Betis",
    cuota: 3.6,
  },
  {
    seleccionId: "bs-mas",
    mercadoId: "barca-sevilla-goles",
    descripcion: "Más de 2,5 goles",
    evento: "Barcelona – Sevilla",
    cuota: 2.1,
  },
  {
    seleccionId: "av-si",
    mercadoId: "athletic-valencia-ambos",
    descripcion: "Marcan los dos",
    evento: "Athletic – Valencia",
    cuota: 1.8,
  },
];

export function usePaginaBoleto() {
  const [elegidas, setElegidas] = useState<readonly string[]>(["rm-1"]);
  const [importe, setImporte] = useState(IMPORTE_INICIAL);
  // Las apuestas hechas, la última la primera, y si la última sigue colgando sin cortar:
  // mientras cuelga, no se enseña en la bandeja.
  const [guardados, setGuardados] = useState<readonly ApuestaGuardada[]>([]);
  const [colgando, setColgando] = useState(false);

  const alternar = (id: string) => {
    setElegidas((e) =>
      e.includes(id) ? e.filter((x) => x !== id) : [...e, id],
    );
  };

  return {
    selecciones: SELECCIONES.map((s) => ({
      ...s,
      elegida: elegidas.includes(s.seleccionId),
      alternar: () => {
        alternar(s.seleccionId);
      },
    })),
    // En el orden en que se eligieron, que es el orden en que se imprimen.
    lineas: elegidas.flatMap((id) =>
      SELECCIONES.filter((s) => s.seleccionId === id),
    ),
    importe,
    onQuitar: alternar,
    onSubirImporte: () => {
      setImporte((i) => importeVecino(i, 1) ?? i);
    },
    onBajarImporte: () => {
      setImporte((i) => importeVecino(i, -1) ?? i);
    },
    // Como hará la aplicación: lo validado es ya una apuesta hecha, deja de estar elegido,
    // y el boleto nuevo empieza con el importe del principio.
    onValidar: (apuesta: ApuestaValidada) => {
      setGuardados((g) => [
        { ...apuesta, id: String(g.length + 1), instanteMs: Date.now() },
        ...g,
      ]);
      setColgando(true);
      setElegidas([]);
      setImporte(IMPORTE_INICIAL);
    },
    onCortar: () => {
      setColgando(false);
    },
    enBandeja: colgando ? guardados.slice(1) : guardados,
    ultima: guardados[0] ?? null,
  };
}
