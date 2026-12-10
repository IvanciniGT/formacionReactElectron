// Las selecciones de ejemplo de las pruebas. Las dos primeras, del mismo mercado.
import type { DatosLinea } from "../../src";

export const LOCAL: DatosLinea = {
  seleccionId: "local",
  mercadoId: "madrid-betis-1x2",
  descripcion: "Real Madrid",
  evento: "Real Madrid – Betis",
  cuota: 1.85,
};

export const EMPATE: DatosLinea = {
  seleccionId: "empate",
  mercadoId: "madrid-betis-1x2",
  descripcion: "Empate",
  evento: "Real Madrid – Betis",
  cuota: 3.6,
};

export const GOLES: DatosLinea = {
  seleccionId: "goles",
  mercadoId: "barca-sevilla-goles",
  descripcion: "Más de 2,5 goles",
  evento: "Barcelona – Sevilla",
  cuota: 2.1,
};

export const AMBOS: DatosLinea = {
  seleccionId: "ambos",
  mercadoId: "athletic-valencia-ambos",
  descripcion: "Marcan los dos",
  evento: "Athletic – Valencia",
  cuota: 1.8,
};
