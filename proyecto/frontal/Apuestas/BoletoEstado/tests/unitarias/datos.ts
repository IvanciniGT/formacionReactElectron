// Los datos de las pruebas: líneas sueltas, una apuesta, y un catálogo pequeño (tres
// partidos con su mercado principal) para los efectos, que lo leen.
import type {
  Evento,
  Mercado,
  Seleccion,
} from "@apuestas-deportivas/catalogo-servicios-api";
import type { ApuestaValidada, LineaBoleto } from "../../src/index.js";

export const linea = (
  seleccionId: string,
  mercadoId = "m1",
  cuota = 1.85,
): LineaBoleto => ({
  seleccionId,
  mercadoId,
  descripcion: `Selección ${seleccionId}`,
  evento: "Real Madrid – Betis",
  cuota,
});

// Al slice le da igual lo que lleve la apuesta: la guarda como llega.
export const APUESTA: ApuestaValidada = {
  tipo: "combinada",
  lineas: [linea("a")],
  importe: 10,
  cuotaTotal: 1.85,
  totalApostado: 10,
  ganancia: 18.5,
  textoTipo: "Simple",
  textoCuotaTotal: "x 1,85",
  textoImporte: "10 €",
  textoTotalApostado: "10,00 €",
  textoGanancia: "18,50 €",
  etiquetaGanancia: "Puedes ganar",
};

const seleccion = (
  id: string,
  descripcion: string,
  cuota: number,
): Seleccion => ({
  id,
  descripcion,
  cuota,
  cuotaInicial: cuota,
  tendencia: "igual",
  resultado: null,
});

const mercado = (
  id: string,
  descripcion: string,
  selecciones: readonly Seleccion[],
  cambios: Partial<Mercado> = {},
): Mercado => ({
  id,
  tipo: id,
  grupo: "principales",
  descripcion,
  estado: "abierto",
  seAdmitenApuestas: true,
  selecciones,
  ...cambios,
});

const evento = (id: string, nombre: string, principal: Mercado): Evento => ({
  id,
  nombre,
  comienzo: new Date("2030-05-11T19:00:00Z"),
  nuevoComienzo: null,
  tipo: { id: "futbol", nombre: "Fútbol" },
  estado: "programado",
  enDirecto: false,
  mercadoPrincipal: principal,
});

export const EVENTOS: readonly Evento[] = [
  evento(
    "e-madrid",
    "Real Madrid – Betis",
    mercado("m-resultado", "Resultado final", [
      seleccion("s-local", "Real Madrid", 1.85),
      seleccion("s-empate", "Empate", 3.6),
      seleccion("s-visitante", "Betis", 4.2),
    ]),
  ),
  evento(
    "e-barca",
    "Barcelona – Sevilla",
    mercado("m-goles", "Total de goles", [
      seleccion("s-mas", "Más de 2,5", 2.1),
      seleccion("s-menos", "Menos de 2,5", 1.72),
    ]),
  ),
  evento(
    "e-cerrado",
    "Athletic – Valencia",
    mercado(
      "m-cerrado",
      "¿Marcan los dos?",
      [seleccion("s-si", "Sí", 1.8), seleccion("s-no", "No", 1.95)],
      { estado: "suspendido", seAdmitenApuestas: false },
    ),
  ),
];
