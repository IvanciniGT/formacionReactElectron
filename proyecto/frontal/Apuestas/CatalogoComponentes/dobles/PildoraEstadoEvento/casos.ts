// Los casos de la píldora, uno por cada cosa que tiene que saber pintar (dia9.md). Van
// relativos a «ahora»: con fechas fijas, mañana todos estarían en el pasado.
import type { PropsPildoraEstadoEvento } from "../../src/PildoraEstadoEvento/PildoraEstadoEvento";

export interface CasoPildora {
  readonly evento: string;
  readonly caso: string;
  readonly props: PropsPildoraEstadoEvento;
}

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

// A una hora en punto de dentro de unos días, como se programa un partido de verdad.
function aLas(ahora: Date, dias: number, horas: number, minutos = 0): Date {
  const fecha = new Date(ahora);
  fecha.setDate(fecha.getDate() + dias);
  fecha.setHours(horas, minutos, 0, 0);
  return fecha;
}

// Uno por estado de la píldora. Los de calendario dependen del día en que se abra la página
// (a final de mes no hay «este mes» a más de una semana): el caso dice cuál se espera, y si
// ese día no es posible, la píldora enseña el que toque.
export function crearCasosPildora(ahora: Date): readonly CasoPildora[] {
  const en = (ms: number) => new Date(ahora.getTime() + ms);
  return [
    {
      evento: "Partido A",
      caso: "OTRO_MES: dentro de 40 días",
      props: { estado: "programado", comienzo: aLas(ahora, 40, 21) },
    },
    {
      evento: "Partido B",
      caso: "ESTE_MES: dentro de 8 días (si el mes da para ello)",
      props: { estado: "programado", comienzo: aLas(ahora, 8, 22) },
    },
    {
      evento: "Partido C",
      caso: "ESTA_SEMANA: dentro de 3 días",
      props: { estado: "programado", comienzo: aLas(ahora, 3, 20) },
    },
    {
      evento: "Partido D",
      caso: "MANANA",
      props: { estado: "programado", comienzo: aLas(ahora, 1, 20) },
    },
    {
      evento: "Partido E",
      caso: "HOY: a más de 6 horas (si el día da para ello)",
      props: { estado: "programado", comienzo: aLas(ahora, 0, 23, 59) },
    },
    {
      evento: "Partido F",
      caso: "CUENTA_ATRAS_HORAS",
      props: { estado: "programado", comienzo: en(2 * HORA + 15 * MINUTO) },
    },
    {
      evento: "Partido G",
      caso: "CUENTA_ATRAS_MINUTOS: baja un minuto cada minuto",
      props: { estado: "programado", comienzo: en(34 * MINUTO) },
    },
    {
      evento: "Partido H",
      caso: "CUENTA_ATRAS_MINUTOS → ULTIMO_MINUTO → DEBERIA_EMPEZAR → CON_RETRASO",
      props: { estado: "programado", comienzo: en(MINUTO + 5000) },
    },
    {
      evento: "Partido I",
      caso: "CON_RETRASO: debía haber empezado",
      props: { estado: "programado", comienzo: en(-5 * MINUTO) },
    },
    {
      evento: "Partido J",
      caso: "EN_JUEGO",
      props: { estado: "enJuego", comienzo: en(-40 * MINUTO) },
    },
    {
      evento: "Partido K",
      caso: "INTERRUMPIDO",
      props: { estado: "interrumpido", comienzo: en(-HORA) },
    },
    {
      evento: "Carrera 1",
      caso: "APLAZADO_HASTA_OTRO_MES: a dentro de 40 días",
      props: {
        estado: "aplazado",
        comienzo: en(-HORA),
        nuevoComienzo: aLas(ahora, 40, 21, 0),
      },
    },
    {
      evento: "Carrera 2",
      caso: "APLAZADO_HASTA_ESTE_MES: a dentro de 8 días (si el mes da para ello)",
      props: {
        estado: "aplazado",
        comienzo: en(-HORA),
        nuevoComienzo: aLas(ahora, 8, 22, 0),
      },
    },
    {
      evento: "Carrera 3",
      caso: "APLAZADO_HASTA_ESTA_SEMANA: a dentro de 2 días",
      props: {
        estado: "aplazado",
        comienzo: en(-HORA),
        nuevoComienzo: aLas(ahora, 2, 18, 30),
      },
    },
    {
      evento: "Carrera 4",
      caso: "APLAZADO_HASTA_MANANA",
      props: {
        estado: "aplazado",
        comienzo: en(-HORA),
        nuevoComienzo: aLas(ahora, 1, 18, 30),
      },
    },
    {
      evento: "Carrera 5",
      caso: "APLAZADO_HASTA_HOY: a última hora de hoy",
      props: {
        estado: "aplazado",
        comienzo: en(-HORA),
        nuevoComienzo: aLas(ahora, 0, 23, 59),
      },
    },
    {
      evento: "Carrera 6",
      caso: "APLAZADO: sin fecha",
      props: { estado: "aplazado", comienzo: en(-HORA) },
    },
    {
      evento: "Carrera 7",
      caso: "CANCELADO",
      props: { estado: "cancelado", comienzo: en(-HORA) },
    },
    {
      evento: "Carrera 8",
      caso: "FINALIZADO",
      props: { estado: "finalizado", comienzo: en(-3 * HORA) },
    },
    {
      evento: "Evento ?",
      caso: "NO_ENCONTRADO",
      props: { estado: "noEncontrado" },
    },
    {
      evento: "Partido L",
      caso: "Servidor 10 min por delante del navegador: dice 20 min, no 30",
      props: {
        estado: "programado",
        comienzo: en(30 * MINUTO),
        desfaseMs: 10 * MINUTO,
      },
    },
  ];
}
