// Los datos de las pruebas: una apuesta como las que guarda el slice «boleto».
import type {
  ApuestaGuardada,
  ApuestaValidada,
} from "@apuestas-deportivas/boleto-estado";
import type {
  BoletoFormalizado,
  Jugador,
} from "@apuestas-deportivas/boleto-servicios-api";

export const VALIDADA: ApuestaValidada = {
  tipo: "combinada",
  lineas: [
    {
      seleccionId: "s-local",
      mercadoId: "m-resultado",
      descripcion: "Resultado final · Real Madrid",
      evento: "Real Madrid – Betis",
      cuota: 1.85,
    },
    {
      seleccionId: "s-mas",
      mercadoId: "m-goles",
      descripcion: "Total de goles · Más de 2,5",
      evento: "Barcelona – Sevilla",
      cuota: 2.1,
    },
  ],
  importe: 10,
  cuotaTotal: 3.89,
  totalApostado: 10,
  ganancia: 38.85,
  textoTipo: "Doble",
  textoCuotaTotal: "x\u00a03,89",
  textoImporte: "10\u00a0€",
  textoTotalApostado: "10,00\u00a0€",
  textoGanancia: "38,85\u00a0€",
  etiquetaGanancia: "Puedes ganar",
};

// Las siete de la tarde en Madrid, en verano y en invierno: la hora del papel es esa.
export const INSTANTE = Date.parse("2030-05-11T17:04:00Z");

export const guardada = (
  id: string,
  localizador: string | undefined = `loc-${id}`,
): ApuestaGuardada => ({ ...VALIDADA, id, instanteMs: INSTANTE, localizador });

export const JUGADOR: Jugador = {
  id: "j-1",
  nombre: "Lucía",
  apellidos: "Prueba",
  estado: "activo",
  saldo: 100,
};

export const FORMALIZADO: BoletoFormalizado = {
  id: "loc-servidor",
  tipo: "combinada",
  importe: 10,
  cuotaTotal: 3.89,
  totalApostado: 10,
  ganancia: 38.85,
  formalizadoEn: new Date(INSTANTE),
  lineas: [],
};
