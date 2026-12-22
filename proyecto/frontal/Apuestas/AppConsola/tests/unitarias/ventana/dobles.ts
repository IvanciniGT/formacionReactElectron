// Los dobles de la ventana: un catálogo pequeño y los tres servicios que necesita la
// consola, sin backend y sin Electron.
//
//   eventos y boletos   stubs (vi.fn): responden lo de aquí, y cada prueba cambia lo suyo
//   resguardos          el fake en memoria: se comporta como el de verdad, sin impresora
import type {
  BoletoFormalizado,
  Jugador,
  ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";
import type {
  Evento,
  EventoDetalle,
  Mercado,
  Seleccion,
  ServicioEventos,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { ServicioResguardosEnMemoria } from "@apuestas-deportivas/resguardos-servicios-fake";
import { NEVER } from "rxjs";
import { vi } from "vitest";

const INSTANTE = new Date("2030-05-11T17:00:00Z");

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
  grupo: string,
  descripcion: string,
  selecciones: readonly Seleccion[],
): Mercado => ({
  id,
  tipo: id,
  grupo,
  descripcion,
  estado: "abierto",
  seAdmitenApuestas: true,
  selecciones,
});

export const RESULTADO = mercado(
  "m-resultado",
  "principales",
  "Resultado final",
  [
    seleccion("s-local", "Real Madrid", 1.85),
    seleccion("s-empate", "Empate", 3.6),
    seleccion("s-visitante", "Betis", 4.2),
  ],
);

export const GOLES = mercado("m-goles", "goles", "Total de goles", [
  seleccion("s-mas", "Más de 2,5", 2.1),
  seleccion("s-menos", "Menos de 2,5", 1.72),
]);

const evento = (
  id: string,
  nombre: string,
  principal: Mercado | null,
): Evento => ({
  id,
  nombre,
  comienzo: new Date("2030-05-11T19:00:00Z"),
  nuevoComienzo: null,
  tipo: { id: "futbol", nombre: "Fútbol" },
  estado: "programado",
  enDirecto: false,
  mercadoPrincipal: principal,
});

export const MADRID = evento("e-madrid", "Real Madrid – Betis", RESULTADO);
// Sin mercado principal: un evento al que todavía no se le han puesto cuotas.
export const SIN_CUOTAS = evento("e-sin", "Athletic – Valencia", null);

const detalle = (de: Evento): EventoDetalle => ({
  ...de,
  grupos: [
    { clave: "principales", nombre: "Principales", numeroMercados: 1 },
    { clave: "goles", nombre: "Goles", numeroMercados: 1 },
  ],
  marca: "1",
  instante: INSTANTE,
});

export const JUGADOR: Jugador = {
  id: "j-1",
  nombre: "Ana",
  apellidos: "Prueba",
  estado: "activo",
  saldo: 500,
};

export const boleto = (id: string): BoletoFormalizado => ({
  id,
  tipo: "combinada",
  importe: 10,
  cuotaTotal: 1.85,
  totalApostado: 10,
  ganancia: 18.5,
  formalizadoEn: INSTANTE,
  lineas: [
    {
      seleccionId: "s-local",
      mercadoId: "m-resultado",
      eventoId: "e-madrid",
      descripcion: "Resultado final · Real Madrid",
      evento: "Real Madrid – Betis",
      cuota: 1.85,
    },
  ],
});

export function crearServicios() {
  const eventos = {
    listarTipos: vi.fn<ServicioEventos["listarTipos"]>().mockResolvedValue([]),
    listarEventos: vi.fn<ServicioEventos["listarEventos"]>().mockResolvedValue({
      eventos: [MADRID, SIN_CUOTAS],
      pagina: 1,
      tamano: 20,
      total: 2,
      hayMas: false,
      marca: "1",
      instante: INSTANTE,
    }),
    obtenerEvento: vi
      .fn<ServicioEventos["obtenerEvento"]>()
      .mockResolvedValue(detalle(MADRID)),
    listarMercados: vi.fn<ServicioEventos["listarMercados"]>((_id, grupo) =>
      Promise.resolve({
        mercados: grupo === "goles" ? [GOLES] : [RESULTADO],
        marca: "1",
        instante: INSTANTE,
      }),
    ),
    // Las cuotas en tiempo real: en estas pruebas no llega ningún cambio.
    cambios: vi.fn<ServicioEventos["cambios"]>(() => NEVER),
    cerrar: vi.fn<ServicioEventos["cerrar"]>().mockResolvedValue(),
  };
  const boletos = {
    obtenerJugador: vi
      .fn<ServicioBoletos["obtenerJugador"]>()
      .mockResolvedValue(JUGADOR),
    listarBoletos: vi
      .fn<ServicioBoletos["listarBoletos"]>()
      .mockResolvedValue([]),
    formalizarBoleto: vi
      .fn<ServicioBoletos["formalizarBoleto"]>()
      .mockResolvedValue(boleto("loc-nuevo")),
  };
  const resguardos = new ServicioResguardosEnMemoria();
  return { eventos, boletos, resguardos };
}
