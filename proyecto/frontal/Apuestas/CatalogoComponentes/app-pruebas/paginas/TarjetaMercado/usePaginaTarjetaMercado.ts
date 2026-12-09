// El laboratorio de la tarjeta: la página hace de catálogo (mueve cuotas, suspende, cierra,
// resuelve) y de boleto (lo que se elige, y apostarlo).
import type {
  EstadoMercado,
  Id,
  Mercado,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { useState } from "react";
import {
  CASOS_TARJETA,
  QUIEN_GANA,
} from "../../../dobles/TarjetaMercado/casos";

function conEstado(mercado: Mercado, estado: EstadoMercado): Mercado {
  return {
    ...mercado,
    estado,
    seAdmitenApuestas: estado === "abierto",
    selecciones: mercado.selecciones.map((s) => ({
      ...s,
      resultado:
        estado === "anulado"
          ? "anulada"
          : estado === "cerrado"
            ? s.resultado
            : null,
    })),
  };
}

export function usePaginaTarjetaMercado() {
  const [mercado, setMercado] = useState(QUIEN_GANA);
  const [elegidas, setElegidas] = useState<readonly Id[]>([]);
  const [apostadas, setApostadas] = useState<readonly Id[]>([]);
  const [montaje, setMontaje] = useState(0);

  // Mueve la cuota de una selección al azar, como haría el operador.
  const moverUnaCuota = () => {
    setMercado((m) => {
      const elegida = Math.floor(Math.random() * m.selecciones.length);
      return {
        ...m,
        selecciones: m.selecciones.map((s, i) => {
          if (i !== elegida) return s;
          const diferencia = Math.random() < 0.5 ? -0.15 : 0.15;
          return {
            ...s,
            cuota: Math.max(
              1.01,
              Math.round((s.cuota + diferencia) * 100) / 100,
            ),
            tendencia: diferencia > 0 ? ("sube" as const) : ("baja" as const),
          };
        }),
      };
    });
  };

  return {
    casos: CASOS_TARJETA,
    mercado,
    elegidas,
    apostadas,
    montaje,
    onElegir: (id: Id) => {
      setElegidas((e) => [...e, id]);
    },
    onQuitar: (id: Id) => {
      setElegidas((e) => e.filter((x) => x !== id));
    },
    apostar: () => {
      setApostadas((a) => [...new Set([...a, ...elegidas])]);
      setElegidas([]);
    },
    moverUnaCuota,
    cambiarEstado: (estado: EstadoMercado) => {
      setMercado((m) => conEstado(m, estado));
    },
    // Cierra el mercado y gana esa selección; pierden las demás.
    resolver: (ganadora: Id) => {
      setMercado((m) => ({
        ...conEstado(m, "cerrado"),
        selecciones: m.selecciones.map((s) => ({
          ...s,
          resultado: s.id === ganadora ? "ganadora" : "perdedora",
        })),
      }));
    },
    reiniciar: () => {
      setMercado(QUIEN_GANA);
      setElegidas([]);
      setApostadas([]);
      setMontaje((n) => n + 1);
    },
  };
}
