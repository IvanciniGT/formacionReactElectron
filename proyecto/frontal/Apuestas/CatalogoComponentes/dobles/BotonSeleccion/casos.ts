// Un caso por cada estado del botón, y los de «Tu apuesta», que se combina con cualquiera.
// Los usan la página de pruebas y las capturas del README.
import type { PropsBotonSeleccion } from "../../src/BotonSeleccion/BotonSeleccion";

const SI: PropsBotonSeleccion = {
  descripcion: "Sí",
  cuota: 2.5,
  tendencia: "igual",
  resultado: null,
  estadoMercado: "abierto",
  elegida: false,
};

export const CASOS_BOTON: readonly {
  readonly caso: string;
  readonly nota: string;
  readonly props: PropsBotonSeleccion;
}[] = [
  { caso: "LIBRE", nota: "Mercado abierto: se puede elegir", props: SI },
  {
    caso: "LIBRE (sube)",
    nota: "La cuota ha subido en su último cambio",
    props: { ...SI, cuota: 2.75, tendencia: "sube" },
  },
  {
    caso: "LIBRE (baja)",
    nota: "La cuota ha bajado en su último cambio",
    props: { ...SI, cuota: 2.2, tendencia: "baja" },
  },
  {
    caso: "ELEGIDA",
    nota: "Está en el boleto; pulsar la quita",
    props: { ...SI, elegida: true },
  },
  {
    caso: "BLOQUEADA",
    nota: "Elegirla completaría todas las del mercado",
    props: { ...SI, apostable: false },
  },
  {
    caso: "SUSPENDIDA",
    nota: "Mercado suspendido: ahora no se apuesta",
    props: { ...SI, estadoMercado: "suspendido" },
  },
  {
    caso: "SUSPENDIDA_ELEGIDA",
    nota: "Suspendido, y estaba en el boleto: se puede quitar",
    props: { ...SI, estadoMercado: "suspendido", elegida: true },
  },
  {
    caso: "PENDIENTE",
    nota: "Mercado cerrado: falta el resultado",
    props: { ...SI, estadoMercado: "cerrado" },
  },
  {
    caso: "GANADORA",
    nota: "Ha ganado",
    props: { ...SI, estadoMercado: "cerrado", resultado: "ganadora" },
  },
  {
    caso: "PERDEDORA",
    nota: "Ha perdido",
    props: { ...SI, estadoMercado: "cerrado", resultado: "perdedora" },
  },
  {
    caso: "ANULADA",
    nota: "Mercado anulado: se devuelve lo apostado",
    props: { ...SI, estadoMercado: "anulado" },
  },
  {
    caso: "ELEGIDA + Tu apuesta",
    nota: "Ya tiene dinero, y está otra vez en el boleto",
    props: { ...SI, elegida: true, apostada: true },
  },
  {
    caso: "GANADORA + Tu apuesta",
    nota: "Tu apuesta ha ganado",
    props: {
      ...SI,
      estadoMercado: "cerrado",
      resultado: "ganadora",
      apostada: true,
    },
  },
  {
    caso: "PERDEDORA + Tu apuesta",
    nota: "Tu apuesta ha perdido",
    props: {
      ...SI,
      estadoMercado: "cerrado",
      resultado: "perdedora",
      apostada: true,
    },
  },
];
