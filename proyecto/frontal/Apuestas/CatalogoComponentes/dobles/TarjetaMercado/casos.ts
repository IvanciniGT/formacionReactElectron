// Un caso por cada estado de la tarjeta, y los del jugador (elegidas, la última bloqueada,
// apostadas). Los usan la página de pruebas y las capturas del README.
import type {
  Mercado,
  ResultadoSeleccion,
  Seleccion,
} from "@apuestas-deportivas/catalogo-servicios-api";
import type { PropsTarjetaMercado } from "../../src/TarjetaMercado/TarjetaMercado";

function seleccion(
  id: string,
  descripcion: string,
  cuota: number,
  resultado: ResultadoSeleccion | null = null,
): Seleccion {
  return {
    id,
    descripcion,
    cuota,
    cuotaInicial: cuota,
    tendencia: "igual",
    resultado,
  };
}

// «¿Marcan goles los dos equipos?», el de dia9.md, y un 1X2 para la regla de «nunca todas».
export const AMBOS_MARCAN: Mercado = {
  id: "ambos",
  tipo: "ambosMarcan",
  grupo: "goles",
  descripcion: "¿Marcan los dos equipos?",
  estado: "abierto",
  seAdmitenApuestas: true,
  selecciones: [seleccion("si", "Sí", 2.5), seleccion("no", "No", 1.87)],
};

export const QUIEN_GANA: Mercado = {
  id: "1x2",
  tipo: "1x2",
  grupo: "principales",
  descripcion: "Quién gana",
  estado: "abierto",
  seAdmitenApuestas: true,
  selecciones: [
    seleccion("1", "Local", 1.85),
    seleccion("x", "Empate", 3.4),
    seleccion("2", "Visitante", 4.1),
  ],
};

function cerrado(
  mercado: Mercado,
  resultados: readonly (ResultadoSeleccion | null)[],
): Mercado {
  return {
    ...mercado,
    estado: "cerrado",
    seAdmitenApuestas: false,
    selecciones: mercado.selecciones.map((s, i) => ({
      ...s,
      resultado: resultados[i] ?? null,
    })),
  };
}

export const CASOS_TARJETA: readonly {
  readonly caso: string;
  readonly nota: string;
  readonly props: PropsTarjetaMercado;
}[] = [
  { caso: "ABIERTO", nota: "Se puede elegir cualquiera", props: QUIEN_GANA },
  {
    caso: "ABIERTO, una elegida",
    nota: "Local está en el boleto",
    props: { ...QUIEN_GANA, elegidas: ["1"] },
  },
  {
    caso: "ABIERTO, la última bloqueada",
    nota: "Con Local y Empate elegidos, Visitante completaría todas",
    props: { ...QUIEN_GANA, elegidas: ["1", "x"] },
  },
  {
    caso: "ABIERTO, de dos solo una",
    nota: "Con Sí elegido, No queda bloqueado",
    props: { ...AMBOS_MARCAN, elegidas: ["si"] },
  },
  {
    caso: "SUSPENDIDO",
    nota: "Por un rato no se apuesta; la elegida se puede quitar",
    props: {
      ...QUIEN_GANA,
      estado: "suspendido",
      seAdmitenApuestas: false,
      elegidas: ["1"],
    },
  },
  {
    caso: "CERRADO",
    nota: "Ya no se apuesta; falta el resultado",
    props: cerrado(QUIEN_GANA, []),
  },
  {
    caso: "RESUELTO",
    nota: "Ganó Local",
    props: cerrado(QUIEN_GANA, ["ganadora", "perdedora", "perdedora"]),
  },
  {
    caso: "RESUELTO, con tus apuestas",
    nota: "Apostaste a Local (ganó) y a Empate (perdió)",
    props: {
      ...cerrado(QUIEN_GANA, ["ganadora", "perdedora", "perdedora"]),
      apostadas: ["1", "x"],
    },
  },
  {
    caso: "ANULADO",
    nota: "Se devuelve lo apostado",
    props: {
      ...AMBOS_MARCAN,
      estado: "anulado",
      seAdmitenApuestas: false,
      selecciones: AMBOS_MARCAN.selecciones.map((s) => ({
        ...s,
        resultado: "anulada" as const,
      })),
      apostadas: ["si"],
    },
  },
  {
    caso: "NO_ENCONTRADO",
    nota: "Quien la usa no tiene el mercado",
    props: { estado: "noEncontrado" },
  },
];
