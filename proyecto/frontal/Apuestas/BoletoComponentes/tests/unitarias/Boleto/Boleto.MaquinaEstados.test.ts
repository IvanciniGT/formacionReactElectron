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
  maquinaCon,
  MAQUINA_INICIAL,
  MS_PARA_VALIDAR,
  TransicionBoleto as T,
  type DatosLinea,
} from "../../../src/Boleto/Boleto.MaquinaEstados";
import { AMBOS, EMPATE, GOLES, LOCAL } from "../datos";

// A quién avisa la máquina al validar, y al cortar.
const alValidar = vi.fn();
const AVISO = { alValidar };
const cortado = vi.fn();
const cortar = (lineas: readonly DatosLinea[], importe = 10) => ({
  lineas,
  importe,
  alCortar: cortado,
});
// Lo que llega de fuera: las líneas, y el importe.
const datos = (lineas: readonly DatosLinea[], importe = 10) => ({
  lineas,
  importe,
});

beforeEach(() => {
  vi.useFakeTimers();
  alValidar.mockClear();
  cortado.mockClear();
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
    const { propiedades } = maquinaCon(datos([LOCAL, GOLES]));

    expect(propiedades.textoCuotaTotal).toMatch(/^x\s3,89$/);
    expect(propiedades.textoTotalApostado).toMatch(/^10,00\s€$/);
    expect(propiedades.textoGanancia).toMatch(/^38,85\s€$/);
    expect(propiedades.textoValidar).toMatch(
      /^¡Mantén pulsado y a por 38,85\s€!$/,
    );
  });

  it("el botón cambia con el estado: pulsado pide aguantar, y al soltar vuelve el premio", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, datos([LOCAL]));

    boleto.ejecutar(T.PULSAR, AVISO);
    expect(boleto.propiedades.textoValidar).toBe("¡Aguanta, aguanta…!");

    boleto.ejecutar(T.SOLTAR);
    expect(boleto.propiedades.textoValidar).toMatch(/a por 18,50\s€!$/);

    boleto.ejecutar(T.VALIDAR, AVISO);
    expect(boleto.propiedades.textoValidar).toBe("");
  });
});

describe("las líneas llegan de fuera", () => {
  it("con líneas, ABIERTO y con la cuenta hecha; sin ellas, VACIO", () => {
    const alCambiar = vi.fn();
    const boleto = crearBoleto(alCambiar);

    alRecibir(boleto, datos([LOCAL, GOLES]));
    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.lineas).toEqual([LOCAL, GOLES]);
    expect(boleto.propiedades.ganancia).toBe(38.85);
    expect(alCambiar).toHaveBeenCalledTimes(1);

    alRecibir(boleto, datos([]));
    expect(boleto.estado).toBe(E.VACIO);
    expect(boleto.propiedades.ganancia).toBe(0);
  });

  it("anotar pide líneas y vaciar pide que no haya: la guarda", () => {
    const boleto = crearBoleto(vi.fn());

    expect(boleto.sePuede(T.ANOTAR, datos([]))).toBe(false);
    expect(boleto.sePuede(T.VACIAR, datos([LOCAL]))).toBe(false);
  });

  it("maquinaCon da la del primer render, sin máquina que la recuerde", () => {
    expect(maquinaCon(datos([]))).toEqual(MAQUINA_INICIAL);
    expect(maquinaCon(datos([], 20)).propiedades.importe).toBe(20);
    expect(maquinaCon(datos([LOCAL]))).toMatchObject({
      estado: E.ABIERTO,
      propiedades: { lineas: [LOCAL], ganancia: 18.5 },
    });
  });
});

describe("el importe llega de fuera", () => {
  it("con el importe cambia la cuenta, sin cambiar de estado; el boleto no lo cambia él", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, datos([LOCAL]));
    expect(boleto.propiedades.ganancia).toBe(18.5);

    alRecibir(boleto, datos([LOCAL], 20));

    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.importe).toBe(20);
    expect(boleto.propiedades.ganancia).toBe(37);
    expect(boleto.propiedades.textoImporte).toMatch(/^20\s€$/);
  });

  it("también con el boleto vacío", () => {
    const boleto = crearBoleto(vi.fn());

    alRecibir(boleto, datos([], 50));

    expect(boleto.estado).toBe(E.VACIO);
    expect(boleto.propiedades.importe).toBe(50);
  });

  it("dice si se puede subir o bajar: no en los extremos de la lista", () => {
    const boleto = crearBoleto(vi.fn());

    alRecibir(boleto, datos([LOCAL], 100));
    expect(boleto.propiedades).toMatchObject({
      puedeSubir: false,
      puedeBajar: true,
    });

    alRecibir(boleto, datos([LOCAL], 1));
    expect(boleto.propiedades).toMatchObject({
      puedeSubir: true,
      puedeBajar: false,
    });
  });
});

describe("validar: mantener pulsado", () => {
  const abierto = (alCambiar = vi.fn()) => {
    const boleto = crearBoleto(alCambiar);
    alRecibir(boleto, datos([LOCAL, GOLES]));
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
    expect(alValidar.mock.calls[0]?.[0]).toMatchObject({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      importe: 10,
      cuotaTotal: 3.89,
      totalApostado: 10,
      ganancia: 38.85,
      textoTipo: "Doble",
      etiquetaGanancia: "Puedes ganar",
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

    alRecibir(boleto, datos([LOCAL]));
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

  it("con el botón pulsado no se cambia el importe: ni subir ni bajar", () => {
    const boleto = abierto();
    expect(boleto.propiedades).toMatchObject({
      puedeSubir: true,
      puedeBajar: true,
    });

    boleto.ejecutar(T.PULSAR, AVISO);

    expect(boleto.propiedades).toMatchObject({
      puedeSubir: false,
      puedeBajar: false,
    });
  });
});

describe("validado", () => {
  const validado = () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, datos([LOCAL, GOLES]));
    boleto.ejecutar(T.VALIDAR, AVISO);
    return boleto;
  };

  it("ya no cambia: ni líneas nuevas, ni importe, ni otra validación", () => {
    const boleto = validado();
    const antes = boleto.propiedades;

    alRecibir(boleto, datos([]));
    alRecibir(boleto, datos([AMBOS]));
    alRecibir(boleto, datos([AMBOS], 50));
    boleto.ejecutarSiSePuede(T.PULSAR, AVISO);
    boleto.ejecutarSiSePuede(T.VALIDAR, AVISO);

    expect(boleto.estado).toBe(E.VALIDADO);
    expect(boleto.propiedades).toBe(antes);
  });

  it("la apuesta es lo que tenía el boleto al validarse", () => {
    const apuesta = apuestaDe(validado().propiedades);

    expect(apuesta).toMatchObject({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      importe: 10,
      cuotaTotal: 3.89,
      totalApostado: 10,
      ganancia: 38.85,
      textoTipo: "Doble",
      etiquetaGanancia: "Puedes ganar",
    });
    // Con sus textos, para quien lo vuelva a enseñar sin rehacer la cuenta.
    expect(apuesta?.textoGanancia).toMatch(/^38,85\s€$/);
    expect(apuesta?.textoCuotaTotal).toMatch(/^x\s3,89$/);
  });

  it("de un boleto vacío no sale ninguna apuesta", () => {
    expect(apuestaDe(MAQUINA_INICIAL.propiedades)).toBeNull();
  });

  it("al cortarlo queda uno nuevo, vacío y con el importe que haya entonces fuera", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, datos([LOCAL], 20));
    boleto.ejecutar(T.VALIDAR, AVISO);

    boleto.ejecutar(T.CORTAR, cortar([]));

    expect(boleto.estado).toBe(E.VACIO);
    expect(boleto.propiedades).toEqual({
      ...MAQUINA_INICIAL.propiedades,
      cortes: 1,
    });
    expect(cortado).toHaveBeenCalledTimes(1);
  });

  it("si al cortarlo hay selecciones fuera, el nuevo sigue abierto con ellas", () => {
    const boleto = validado();

    alCortar(boleto, cortar([AMBOS]));

    expect(boleto.estado).toBe(E.ABIERTO);
    expect(boleto.propiedades.lineas).toEqual([AMBOS]);
    expect(boleto.propiedades.ganancia).toBe(18);
    expect(boleto.propiedades.cortes).toBe(1);
    expect(cortado).toHaveBeenCalledTimes(1);
  });

  it("si no hay ninguna, queda vacío; y cada forma de cortar pide lo suyo", () => {
    const boleto = validado();

    expect(boleto.sePuede(T.CORTAR, cortar([AMBOS]))).toBe(false);
    expect(boleto.sePuede(T.CORTAR_Y_SEGUIR, cortar([]))).toBe(false);
    alCortar(boleto, cortar([]));

    expect(boleto.estado).toBe(E.VACIO);
  });

  it("solo se corta un boleto validado", () => {
    const boleto = crearBoleto(vi.fn());
    alRecibir(boleto, datos([LOCAL]));

    expect(boleto.sePuede(T.CORTAR, cortar([]))).toBe(false);
  });
});

describe("DESTRUIR", () => {
  it("para el temporizador: aunque estuviera pulsado, ya no se valida", () => {
    const alCambiar = vi.fn();
    const boleto = crearBoleto(alCambiar);
    alRecibir(boleto, datos([LOCAL]));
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
    alRecibir(boleto, datos([LOCAL]));
    expect(boleto.estado).toBe(E.DESTRUIDO);
  });
});
