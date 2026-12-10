// La lógica de la página: hace de «quien lleva las selecciones». Unas cuantas de ejemplo
// que se eligen y se quitan, y lo último que el boleto ha validado.
import { useState } from "react";
import type { Apuesta, DatosLinea } from "../../../src";

// Dos del mismo mercado (las dos primeras), para ver el paso a apuestas sueltas.
export const SELECCIONES: readonly DatosLinea[] = [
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
  const [ultima, setUltima] = useState<Apuesta | null>(null);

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
    onQuitar: alternar,
    // Como hará la aplicación: lo validado deja de estar elegido.
    onValidar: (apuesta: Apuesta) => {
      setUltima(apuesta);
      setElegidas([]);
    },
    ultima,
  };
}
