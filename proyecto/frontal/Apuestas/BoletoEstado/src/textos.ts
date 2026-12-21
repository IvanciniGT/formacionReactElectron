// Cómo se dice una cuenta: el nombre de la apuesta y el dinero con su formato. Aquí, y no
// en el componente que lo pinta, porque lo necesitan dos: el boleto que se está haciendo y
// las apuestas que llegan del servidor, que tienen que leerse igual.
import type { CuentaBoleto } from "./cuenta.js";

// El dinero, como se lee. Con espacio de no separación: que «18,50» y «€» no queden en
// líneas distintas.
const formatoDinero = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const enEuros = (euros: number) =>
  `${formatoDinero.format(euros)}\u00a0€`;

const NOMBRES_COMBINADA = ["", "Simple", "Doble", "Triple"];

export interface NombreDeCuenta {
  readonly textoTipo: string;
  readonly etiquetaGanancia: string;
}

// En simples lo que se gana es un máximo (de dos del mismo mercado solo puede salir una):
// por eso la etiqueta cambia.
export function nombrarCuenta(
  cuenta: CuentaBoleto,
  numeroDeLineas: number,
): NombreDeCuenta {
  switch (cuenta.tipo) {
    case null:
      return { textoTipo: "Sin selecciones", etiquetaGanancia: "Puedes ganar" };
    case "simples":
      return {
        textoTipo: `${String(numeroDeLineas)} simples`,
        etiquetaGanancia: "Ganas hasta",
      };
    case "combinada":
      return {
        textoTipo:
          NOMBRES_COMBINADA[numeroDeLineas] ??
          `Combinada de ${String(numeroDeLineas)}`,
        etiquetaGanancia: "Puedes ganar",
      };
  }
}

export interface TextosDeCuenta {
  readonly textoCuotaTotal: string;
  readonly textoImporte: string;
  readonly textoTotalApostado: string;
  readonly textoGanancia: string;
}

export function textosDeCuenta(
  cuenta: CuentaBoleto,
  importe: number,
): TextosDeCuenta {
  return {
    textoCuotaTotal:
      cuenta.cuotaTotal === null
        ? ""
        : `x\u00a0${formatoDinero.format(cuenta.cuotaTotal)}`,
    textoImporte: `${String(importe)}\u00a0€`,
    textoTotalApostado: enEuros(cuenta.totalApostado),
    textoGanancia: enEuros(cuenta.ganancia),
  };
}
