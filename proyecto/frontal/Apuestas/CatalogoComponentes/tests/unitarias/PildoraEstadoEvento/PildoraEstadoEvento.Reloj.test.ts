// Las cuentas del reloj de la máquina, sin temporizadores ni React: con una hora de comienzo
// y una hora actual, en qué estado está la píldora y cuándo cambia. Las fronteras se prueban
// al milisegundo, porque es donde se equivoca un < por un <=.
import { describe, expect, it } from "vitest";
import {
  EstadoPildora as E,
  proximoCambio,
  situar,
  situarAplazado,
} from "../../../src/PildoraEstadoEvento/PildoraEstadoEvento.MaquinaEstados";

const SEGUNDO = 1000;
const MINUTO = 60 * SEGUNDO;
const HORA = 60 * MINUTO;

// Jueves 10 de diciembre de 2026, a las 20:00, en hora local.
const AHORA = new Date(2026, 11, 10, 20, 0).getTime();

describe("situar: un evento programado según lo que falta", () => {
  it.each([
    ["6 h + 1 ms", 6 * HORA + 1, E.MANANA, 0],
    ["6 h justas", 6 * HORA, E.CUENTA_ATRAS_HORAS, 360],
    [
      "59 min 30 s: redondea a 60",
      59 * MINUTO + 30 * SEGUNDO,
      E.CUENTA_ATRAS_HORAS,
      60,
    ],
    [
      "59 min 30 s - 1 ms",
      59 * MINUTO + 30 * SEGUNDO - 1,
      E.CUENTA_ATRAS_MINUTOS,
      59,
    ],
    [
      "29 min 59 s: redondea a 30",
      29 * MINUTO + 59 * SEGUNDO,
      E.CUENTA_ATRAS_MINUTOS,
      30,
    ],
    ["30 s: redondea a 1", 30 * SEGUNDO, E.CUENTA_ATRAS_MINUTOS, 1],
    ["30 s - 1 ms", 30 * SEGUNDO - 1, E.ULTIMO_MINUTO, 0],
    ["1 ms", 1, E.ULTIMO_MINUTO, 0],
    ["la hora justa", 0, E.DEBERIA_EMPEZAR, 0],
    ["59,999 s tarde", -(MINUTO - 1), E.DEBERIA_EMPEZAR, 0],
    ["1 min tarde", -MINUTO, E.CON_RETRASO, 1],
    ["5 min 59 s tarde", -(5 * MINUTO + 59 * SEGUNDO), E.CON_RETRASO, 5],
  ])("faltan %s: %s", (_caso, faltan, estado, minutos) => {
    expect(situar(AHORA + faltan, AHORA)).toEqual({ estado, minutos });
  });

  it.each([
    [
      "hoy, a más de 6 h",
      new Date(2026, 11, 10, 10, 0),
      new Date(2026, 11, 10, 20, 0),
      E.HOY,
    ],
    ["mañana", AHORA, new Date(2026, 11, 11, 18, 0), E.MANANA],
    [
      "2 días: esta semana",
      AHORA,
      new Date(2026, 11, 12, 20, 0),
      E.ESTA_SEMANA,
    ],
    [
      "6 días: esta semana",
      AHORA,
      new Date(2026, 11, 16, 20, 0),
      E.ESTA_SEMANA,
    ],
    ["7 días: este mes", AHORA, new Date(2026, 11, 17, 20, 0), E.ESTE_MES],
    ["otro mes", AHORA, new Date(2027, 0, 5, 20, 0), E.OTRO_MES],
    ["mismo mes de otro año", AHORA, new Date(2027, 11, 20, 20, 0), E.OTRO_MES],
  ])("lejos, %s", (_caso, ahora, comienzo, estado) => {
    const ahoraMs = typeof ahora === "number" ? ahora : ahora.getTime();
    expect(situar(comienzo.getTime(), ahoraMs)).toEqual({
      estado,
      minutos: 0,
    });
  });
});

describe("el día de un aplazado: días de calendario, no de 24 horas", () => {
  it("a las 23:50, algo de las 06:10 del día siguiente ya es mañana", () => {
    expect(
      situarAplazado(
        new Date(2026, 11, 11, 6, 10).getTime(),
        new Date(2026, 11, 10, 23, 50).getTime(),
      ),
    ).toBe(E.APLAZADO_HASTA_MANANA);
  });

  it("a las 00:10, algo de las 23:50 del mismo día es hoy", () => {
    expect(
      situarAplazado(
        new Date(2026, 11, 10, 23, 50).getTime(),
        new Date(2026, 11, 10, 0, 10).getTime(),
      ),
    ).toBe(E.APLAZADO_HASTA_HOY);
  });

  it.each([
    [
      "dentro de 3 días: esta semana",
      new Date(2026, 11, 13, 20, 0),
      E.APLAZADO_HASTA_ESTA_SEMANA,
    ],
    [
      "dentro de 7 días: este mes",
      new Date(2026, 11, 17, 20, 0),
      E.APLAZADO_HASTA_ESTE_MES,
    ],
    [
      "el mes que viene",
      new Date(2027, 0, 5, 20, 0),
      E.APLAZADO_HASTA_OTRO_MES,
    ],
  ])("%s", (_caso, fecha, estado) => {
    expect(
      situarAplazado(fecha.getTime(), new Date(2026, 11, 10, 20, 0).getTime()),
    ).toBe(estado);
  });
});

// La clave de lo que pinta la píldora: con el mismo comienzo, el texto depende solo del
// estado y los minutos.
const texto = (comienzoMs: number, ahoraMs: number) =>
  JSON.stringify(situar(comienzoMs, ahoraMs));

describe("proximoCambio: el temporizador justo, ni antes ni después", () => {
  // Cuánto falta para empezar, en muchos puntos distintos: de semanas a minutos de retraso,
  // y justo a ambos lados de cada frontera.
  const FALTAN = [
    40 * 24 * HORA,
    8 * 24 * HORA + 3 * HORA,
    3 * 24 * HORA,
    26 * HORA,
    7 * HORA,
    6 * HORA + 1,
    6 * HORA,
    2 * HORA + 15 * MINUTO + 17 * SEGUNDO,
    60 * MINUTO,
    59 * MINUTO + 30 * SEGUNDO,
    29 * MINUTO + 31 * SEGUNDO,
    MINUTO,
    30 * SEGUNDO,
    30 * SEGUNDO - 1,
    1,
    0,
    -1,
    -MINUTO + 1,
    -MINUTO,
    -7 * MINUTO - 12 * SEGUNDO,
  ];

  it.each(FALTAN)(
    "faltando %i ms: hasta el cambio el texto no varía",
    (faltan) => {
      const comienzo = AHORA + faltan;
      const cambio = proximoCambio(comienzo, AHORA);

      expect(cambio).toBeGreaterThan(AHORA);
      expect(texto(comienzo, cambio - 1)).toBe(texto(comienzo, AHORA));
    },
  );

  // En la cuenta atrás y el retraso el cambio es seguro: cambian los minutos o el estado.
  // En los del día no siempre (a medianoche, OTRO_MES puede seguir siéndolo).
  it.each(FALTAN.filter((faltan) => faltan <= 6 * HORA))(
    "faltando %i ms: en el cambio, el texto ya es otro",
    (faltan) => {
      const comienzo = AHORA + faltan;
      const cambio = proximoCambio(comienzo, AHORA);

      expect(texto(comienzo, cambio)).not.toBe(texto(comienzo, AHORA));
    },
  );

  it("lejos, cambia a medianoche", () => {
    const comienzo = new Date(2026, 11, 12, 20, 0).getTime();

    expect(proximoCambio(comienzo, AHORA)).toBe(
      new Date(2026, 11, 11, 0, 0).getTime(),
    );
  });

  it("lejos pero hoy, cambia a 6 horas de empezar aunque no sea medianoche", () => {
    const comienzo = new Date(2026, 11, 10, 23, 0).getTime();
    const ahora = new Date(2026, 11, 10, 10, 0).getTime();

    expect(proximoCambio(comienzo, ahora)).toBe(comienzo - 6 * HORA);
  });
});
