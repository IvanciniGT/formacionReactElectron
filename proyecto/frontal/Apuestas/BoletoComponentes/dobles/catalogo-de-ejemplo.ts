// Tres partidos de ejemplo con su mercado principal, para las pruebas y la app de pruebas.
// Un 1X2 (tres selecciones) y dos mercados de dos, para ver la regla de «nunca todas».
import type {
  Evento,
  Mercado,
  Seleccion,
} from "@apuestas-deportivas/catalogo-servicios-api";

function seleccion(id: string, descripcion: string, cuota: number): Seleccion {
  return {
    id,
    descripcion,
    cuota,
    cuotaInicial: cuota,
    tendencia: "igual",
    resultado: null,
  };
}

function mercado(
  id: string,
  descripcion: string,
  selecciones: readonly Seleccion[],
): Mercado {
  return {
    id,
    tipo: id,
    grupo: "principales",
    descripcion,
    estado: "abierto",
    seAdmitenApuestas: true,
    selecciones,
  };
}

function evento(id: string, nombre: string, principal: Mercado): Evento {
  return {
    id,
    nombre,
    comienzo: new Date(2030, 4, 11, 21, 0),
    nuevoComienzo: null,
    tipo: { id: "futbol", nombre: "Fútbol" },
    estado: "programado",
    enDirecto: false,
    mercadoPrincipal: principal,
  };
}

export const RESULTADO = mercado("m-resultado", "Resultado final", [
  seleccion("s-local", "Real Madrid", 1.85),
  seleccion("s-empate", "Empate", 3.6),
  seleccion("s-visitante", "Betis", 4.2),
]);

export const GOLES = mercado("m-goles", "Total de goles", [
  seleccion("s-mas", "Más de 2,5", 2.1),
  seleccion("s-menos", "Menos de 2,5", 1.72),
]);

export const AMBOS = mercado("m-ambos", "¿Marcan los dos?", [
  seleccion("s-si", "Sí", 1.8),
  seleccion("s-no", "No", 1.95),
]);

export const EVENTOS: readonly Evento[] = [
  evento("e-madrid", "Real Madrid – Betis", RESULTADO),
  evento("e-barca", "Barcelona – Sevilla", GOLES),
  evento("e-athletic", "Athletic – Valencia", AMBOS),
];
