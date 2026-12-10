// Las selecciones de ejemplo de las pruebas. Las dos primeras, del mismo mercado.
import type {
  ApuestaGuardada,
  LineaBoleto as DatosLinea,
} from "@apuestas-deportivas/boleto-estado";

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

// Un boleto validado y guardado, hecho con la máquina del boleto: con sus textos de verdad.
import { apuestaDe, maquinaCon } from "../../src/Boleto/Boleto.MaquinaEstados";

export function guardada(
  id: string,
  lineas: readonly DatosLinea[] = [LOCAL, GOLES],
): ApuestaGuardada {
  const apuesta = apuestaDe(maquinaCon({ lineas, importe: 10 }).propiedades);
  if (apuesta === null) throw new Error("un boleto guardado tiene líneas");
  return { ...apuesta, id, instanteMs: 0 };
}
