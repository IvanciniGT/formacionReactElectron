// La máquina del boleto sin React: las cuentas, qué se puede hacer en cada estado, y el
// temporizador que valida al mantener pulsado.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  alCortar,
  alRecibir,
  apuestaDe,
  calcular,
  crearBoleto,
  EstadoBoleto as E,
  importeVecino,
  IMPORTES,
  maquinaCon,
  MAQUINA_INICIAL,
  MS_PARA_VALIDAR,
  TransicionBoleto as T,
} from "../../../src/Boleto/Boleto.MaquinaEstados";
import { AMBOS, EMPATE, GOLES, LOCAL } from "../datos";

// A quién avisa la máquina al validar.
const alValidar = vi.fn();
const AVISO = { alValidar };

beforeEach(() => {
  vi.useFakeTimers();
  alValidar.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("calcular", () => {
  it("sin líneas: ni tipo ni dinero", () => {
    expect(calcular([], 10)).toEqual({
      tipo: null,
      textoTipo: "Sin selecciones",
      cuotaTotal: null,
      totalApostado: 0,
      ganancia: 0,
      etiquetaGanancia: "Puedes ganar",
    });
  });

  it("una línea: una simple, a su cuota", () => {
    expect(calcular([LOCAL], 10)).toMatchObject({
      tipo: "combinada",
      textoTipo: "Simple",
      cuotaTotal: 1.85,
      totalApostado: 10,
      ganancia: 18.5,
    });
  });

  it("de mercados distintos: combinada, las cuotas se multiplican y se apuesta una vez", () => {
    expect(calcular([LOCAL, GOLES], 10)).toMatchObject({
      tipo: "combinada",
      textoTipo: "Doble",
      cuotaTotal: 3.89,
      totalApostado: 10,
      // 1,85 × 2,1 × 10, al céntimo: en coma flotante sale 38,850000000000001.
      ganancia: 38.85,
      etiquetaGanancia: "Puedes ganar",
    });
    expect(calcular([LOCAL, GOLES, AMBOS], 20)).toMatchObject({
      textoTipo: "Triple",
      totalApostado: 20,
      ganancia: 139.86,
    });
  });

  it("a partir de cuatro, «Combinada de N»", () => {
    const cuarta = { ...AMBOS, seleccionId: "otra", mercadoId: "otro" };
    expect(calcular([LOCAL, GOLES, AMBOS, cuarta], 1).textoTipo).toBe(
      "Combinada de 4",
    );
  });

  it("dos del mismo mercado: simples, una apuesta por línea", () => {
    expect(calcular([LOCAL, EMPATE], 10)).toEqual({
      tipo: "simples",
      textoTipo: "2 simples",
      cuotaTotal: null,
      totalApostado: 20,
      // De las dos solo puede ganar una: lo máximo es la mejor cuota, la del empate.
      ganancia: 36,
      etiquetaGanancia: "Ganas hasta",
    });
  });

  it("en simples, lo máximo es la mejor cuota de cada mercado", () => {
    expect(calcular([LOCAL, EMPATE, GOLES], 10)).toMatchObject({
      textoTipo: "3 simples",
      totalApostado: 30,
      // 3,6 × 10 del primer mercado y 2,1 × 10 del segundo.
      ganancia: 57,
    });
  });
});

describe("los textos del ticket, en las propiedades", () => {
  it("vacío: sin cuota, y con el botón invitando a elegir", () => {
    expect(MAQUINA_INICIAL.propiedades).toMatchObject({
      textoCuotaTotal: "",
      textoValidar: "Elige una cuota para jugar",
    });
    expect(MAQUINA_INICIAL.propiedades.textoImporte).toMatch(/^10\s€$/);
    expect(MAQUINA_INICIAL.propiedades.textoTotalApostado).toMatch(/^0,00\s€$/);
  });

  it("con líneas: cuota, importe, total y ganancia ya con su formato, y el botón con el premio", () => {
    const { propiedades } = maquinaCon([LOCAL, GOLES]);

    expect(propiedades.textoCuotaTotal).toMatch(/^x\s3,89$/);
    expect(propiedades.textoTotalApostado).toMatch(/^10,00\s€$/);
    expect(propiedades.textoGanancia).toMatch(/^38,85\s€$/);
    expect(propiedades.textoValidar).toMatch(
      /^¡Mantén pulsado y a por 38,85\s€!$/,
    );
  });

  it("el botón cambia con el estado: pulsado pide aguantar, y al soltar vuelve el premio", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, [LOCAL]);

    boleto.ejecutar(T.PULSAR, AVISO);
    expect(boleto.propiedades.textoValidar).toBe("¡Aguanta, aguanta…!");

    boleto.ejecutar(T.SOLTAR);
    expect(boleto.propiedades.textoValidar).toMatch(/a por 18,50\s€!$/);

    boleto.ejecutar(T.VALIDAR, AVISO);
    expect(boleto.propiedades.textoValidar).toBe("");
  });
});

describe("importeVecino", () => {
  it("el siguiente y el anterior de la lista; null en los extremos", () => {
    expect(importeVecino(10, 1)).toBe(20);
    expect(importeVecino(10, -1)).toBe(5);
    expect(importeVecino(IMPORTES[0] ?? 0, -1)).toBeNull();
    expect(importeVecino(IMPORTES.at(-1) ?? 0, 1)).toBeNull();
  });
});

describe("las líneas llegan de fuera", () => {
  it("con líneas, ABIERTO y con la cuenta hecha; sin ellas, VACIO", () => {
    const alCambiar = vi.fn();
    const boleto = crearBoleto(alCambiar);

    alRecibir(boleto, [LOCAL, GOLES]);
    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.lineas).toEqual([LOCAL, GOLES]);
    expect(boleto.propiedades.ganancia).toBe(38.85);
    expect(alCambiar).toHaveBeenCalledTimes(1);

    alRecibir(boleto, []);
    expect(boleto.estado).toBe(E.VACIO);
    expect(boleto.propiedades.ganancia).toBe(0);
  });

  it("anotar pide líneas y vaciar pide que no haya: la guarda", () => {
    const boleto = crearBoleto(vi.fn());

    expect(boleto.sePuede(T.ANOTAR, { lineas: [] })).toBe(false);
    expect(boleto.sePuede(T.VACIAR, { lineas: [LOCAL] })).toBe(false);
  });

  it("maquinaCon da la del primer render, sin máquina que la recuerde", () => {
    expect(maquinaCon([])).toBe(MAQUINA_INICIAL);
    expect(maquinaCon([LOCAL])).toMatchObject({
      estado: E.ABIERTO,
      propiedades: { lineas: [LOCAL], ganancia: 18.5 },
    });
  });
});

describe("el importe", () => {
  it("sube y baja por la lista, y rehace la cuenta sin cambiar de estado", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, [LOCAL]);

    boleto.ejecutar(T.SUBIR_IMPORTE);
    expect(boleto.propiedades.importe).toBe(20);
    expect(boleto.propiedades.ganancia).toBe(37);
    expect(boleto.estado).toBe(E.ABIERTO);

    boleto.ejecutar(T.BAJAR_IMPORTE);
    boleto.ejecutar(T.BAJAR_IMPORTE);
    expect(boleto.propiedades.importe).toBe(5);
  });

  it("también con el boleto vacío, y se conserva al llegar las líneas", () => {
    const boleto = crearBoleto(vi.fn());

    boleto.ejecutar(T.SUBIR_IMPORTE);
    expect(boleto.estado).toBe(E.VACIO);
    alRecibir(boleto, [LOCAL]);

    expect(boleto.propiedades.importe).toBe(20);
    expect(boleto.propiedades.ganancia).toBe(37);
  });

  it("no pasa de los extremos", () => {
    const boleto = crearBoleto(vi.fn());
    for (let i = 0; i < IMPORTES.length; i++) {
      boleto.ejecutarSiSePuede(T.SUBIR_IMPORTE);
    }

    expect(boleto.propiedades.importe).toBe(100);
    expect(boleto.sePuede(T.SUBIR_IMPORTE, undefined)).toBe(false);
    expect(() => {
      boleto.ejecutar(T.SUBIR_IMPORTE);
    }).toThrow("subirImporte no se puede hacer desde VACIO");
  });
});

describe("validar: mantener pulsado", () => {
  const abierto = (alCambiar = vi.fn()) => {
    const boleto = crearBoleto(alCambiar);
    alRecibir(boleto, [LOCAL, GOLES]);
    return boleto;
  };

  it("al pulsar pasa a VALIDANDO; aguantando lo que toca, se valida solo", () => {
    const boleto = abierto();

    boleto.ejecutar(T.PULSAR, AVISO);
    expect(boleto.estado).toBe(E.VALIDANDO);

    vi.advanceTimersByTime(MS_PARA_VALIDAR - 1);
    expect(boleto.estado).toBe(E.VALIDANDO);

    vi.advanceTimersByTime(1);
    expect(boleto.estado).toBe(E.VALIDADO);
    expect(boleto.propiedades.temporizador).toBeNull();
  });

  it("al validarse avisa, una vez, con la apuesta; mientras se aguanta, todavía no", () => {
    const boleto = abierto();
    boleto.ejecutar(T.PULSAR, AVISO);

    vi.advanceTimersByTime(MS_PARA_VALIDAR - 1);
    expect(alValidar).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(alValidar).toHaveBeenCalledTimes(1);
    expect(alValidar).toHaveBeenCalledWith({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      importe: 10,
      cuotaTotal: 3.89,
      totalApostado: 10,
      ganancia: 38.85,
    });
  });

  it("si se suelta antes, vuelve a ABIERTO y ya no se valida", () => {
    const boleto = abierto();
    boleto.ejecutar(T.PULSAR, AVISO);
    vi.advanceTimersByTime(MS_PARA_VALIDAR - 1);

    boleto.ejecutar(T.SOLTAR);
    vi.advanceTimersByTime(MS_PARA_VALIDAR * 2);

    expect(boleto.estado).toBe(E.ABIERTO);
    expect(vi.getTimerCount()).toBe(0);
    expect(alValidar).not.toHaveBeenCalled();
  });

  it("si cambian las líneas con el botón pulsado, se cancela: se iba a validar otra cosa", () => {
    const boleto = abierto();
    boleto.ejecutar(T.PULSAR, AVISO);

    alRecibir(boleto, [LOCAL]);
    vi.advanceTimersByTime(MS_PARA_VALIDAR * 2);

    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.lineas).toEqual([LOCAL]);
  });

  it("con el teclado se valida sin esperar, desde ABIERTO", () => {
    const boleto = abierto();

    boleto.ejecutar(T.VALIDAR, AVISO);

    expect(boleto.estado).toBe(E.VALIDADO);
  });

  it("un boleto vacío no se puede pulsar ni validar", () => {
    const boleto = crearBoleto(vi.fn());

    expect(boleto.sePuede(T.PULSAR, AVISO)).toBe(false);
    expect(boleto.sePuede(T.VALIDAR, AVISO)).toBe(false);
  });

  it("con el botón pulsado no se cambia el importe", () => {
    const boleto = abierto();
    boleto.ejecutar(T.PULSAR, AVISO);

    expect(boleto.sePuede(T.SUBIR_IMPORTE, undefined)).toBe(false);
  });
});

describe("validado", () => {
  const validado = () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, [LOCAL, GOLES]);
    boleto.ejecutar(T.VALIDAR, AVISO);
    return boleto;
  };

  it("ya no cambia: ni líneas nuevas, ni importe, ni otra validación", () => {
    const boleto = validado();
    const antes = boleto.propiedades;

    alRecibir(boleto, []);
    alRecibir(boleto, [AMBOS]);
    boleto.ejecutarSiSePuede(T.SUBIR_IMPORTE);
    boleto.ejecutarSiSePuede(T.PULSAR, AVISO);
    boleto.ejecutarSiSePuede(T.VALIDAR, AVISO);

    expect(boleto.estado).toBe(E.VALIDADO);
    expect(boleto.propiedades).toBe(antes);
  });

  it("la apuesta es lo que tenía el boleto al validarse", () => {
    expect(apuestaDe(validado().propiedades)).toEqual({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      importe: 10,
      cuotaTotal: 3.89,
      totalApostado: 10,
      ganancia: 38.85,
    });
  });

  it("de un boleto vacío no sale ninguna apuesta", () => {
    expect(apuestaDe(MAQUINA_INICIAL.propiedades)).toBeNull();
  });

  it("al cortarlo queda uno nuevo, vacío y con el importe del principio", () => {
    const boleto = crearBoleto(vi.fn());
    boleto.ejecutar(T.SUBIR_IMPORTE);
    alRecibir(boleto, [LOCAL]);
    boleto.ejecutar(T.VALIDAR, AVISO);

    boleto.ejecutar(T.CORTAR, { lineas: [] });

    expect(boleto.estado).toBe(E.VACIO);
    expect(boleto.propiedades).toBe(MAQUINA_INICIAL.propiedades);
  });

  it("si al cortarlo hay selecciones fuera, el nuevo sigue abierto con ellas", () => {
    const boleto = validado();

    alCortar(boleto, [AMBOS]);

    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.lineas).toEqual([AMBOS]);
    expect(boleto.propiedades.ganancia).toBe(18);
  });

  it("si no hay ninguna, queda vacío; y cada forma de cortar pide lo suyo", () => {
    const boleto = validado();

    expect(boleto.sePuede(T.CORTAR, { lineas: [AMBOS] })).toBe(false);
    expect(boleto.sePuede(T.CORTAR_Y_SEGUIR, { lineas: [] })).toBe(false);
    alCortar(boleto, []);

    expect(boleto.estado).toBe(E.VACIO);
  });

  it("solo se corta un boleto validado", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, [LOCAL]);

    expect(boleto.sePuede(T.CORTAR, { lineas: [] })).toBe(false);
  });
});

describe("DESTRUIR", () => {
  it("para el temporizador: aunque estuviera pulsado, ya no se valida", () => {
    const alCambiar = vi.fn();
    const boleto = crearBoleto(alCambiar);
    alRecibir(boleto, [LOCAL]);
    boleto.ejecutar(T.PULSAR, AVISO);

    boleto.ejecutar(T.DESTRUIR);
    alCambiar.mockClear();
    vi.advanceTimersByTime(MS_PARA_VALIDAR * 2);

    expect(boleto.estado).toBe(E.DESTRUIDO);
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it("dos veces no se puede, y destruido no hace caso a nada", () => {
    const boleto = crearBoleto(vi.fn());
    boleto.ejecutar(T.DESTRUIR);

    expect(() => {
      boleto.ejecutar(T.DESTRUIR);
    }).toThrow("destruir no se puede hacer desde DESTRUIDO");
    alRecibir(boleto, [LOCAL]);
    expect(boleto.estado).toBe(E.DESTRUIDO);
  });
});
