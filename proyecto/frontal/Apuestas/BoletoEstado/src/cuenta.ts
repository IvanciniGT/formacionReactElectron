// Las cuentas de un boleto: qué apuesta sale de unas líneas y un importe, y cuánto se puede
// ganar. Funciones puras, sin Redux ni React: las usan los selectores, y quien pinte el
// boleto. El servidor tendrá que dar lo mismo.
import type { LineaBoleto, TipoApuesta } from "./estado.js";

// Los importes entre los que se mueve el jugador.
export const IMPORTES: readonly number[] = [1, 2, 5, 10, 20, 50, 100];
export const IMPORTE_INICIAL = 10;

// El importe de al lado en la lista, o null si no hay más.
export function importeVecino(importe: number, pasos: 1 | -1): number | null {
  return IMPORTES[IMPORTES.indexOf(importe) + pasos] ?? null;
}

export interface CuentaBoleto {
  // null con el boleto vacío.
  readonly tipo: TipoApuesta | null;
  // Solo en una combinada: el producto de las cuotas.
  readonly cuotaTotal: number | null;
  readonly totalApostado: number;
  // Lo que se puede ganar. En simples es lo máximo: de dos del mismo mercado solo puede
  // ganar una, así que cuenta la mejor cuota de cada mercado.
  readonly ganancia: number;
}

// El dinero, al céntimo: 1,85 × 2,1 × 10 no da 38,85 en coma flotante.
const alCentimo = (euros: number) => Math.round(euros * 100) / 100;

export function calcularCuenta(
  lineas: readonly Readonly<LineaBoleto>[],
  importe: number,
): CuentaBoleto {
  if (lineas.length === 0) {
    return { tipo: null, cuotaTotal: null, totalApostado: 0, ganancia: 0 };
  }
  // La mejor cuota de cada mercado: si hay tantas como líneas, ninguna comparte mercado.
  const mejorPorMercado = new Map<string, number>();
  for (const linea of lineas) {
    mejorPorMercado.set(
      linea.mercadoId,
      Math.max(mejorPorMercado.get(linea.mercadoId) ?? 0, linea.cuota),
    );
  }
  if (mejorPorMercado.size < lineas.length) {
    const mejores = [...mejorPorMercado.values()];
    return {
      tipo: "simples",
      cuotaTotal: null,
      totalApostado: alCentimo(importe * lineas.length),
      ganancia: alCentimo(mejores.reduce((suma, c) => suma + c * importe, 0)),
    };
  }
  const cuotaTotal = lineas.reduce((producto, l) => producto * l.cuota, 1);
  return {
    tipo: "combinada",
    cuotaTotal: alCentimo(cuotaTotal),
    totalApostado: importe,
    ganancia: alCentimo(cuotaTotal * importe),
  };
}
