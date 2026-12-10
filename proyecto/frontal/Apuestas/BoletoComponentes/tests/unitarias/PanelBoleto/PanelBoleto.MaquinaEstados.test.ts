// La máquina del panel sin React: cuándo sale, cuándo se esconde solo y cuándo avisa.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  alRecibir,
  crearPanel,
  EstadoPanel as E,
  MS_PARA_OCULTARSE,
  TransicionPanel as T,
} from "../../../src/PanelBoleto/PanelBoleto.MaquinaEstados";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const visible = () => {
  const panel = crearPanel(vi.fn());
  panel.ejecutar(T.ENSENAR, { pendientes: 2 });
  return panel;
};

describe("salir y esconderse", () => {
  it("nace oculto y sin saber cuántas selecciones hay", () => {
    const panel = crearPanel(vi.fn());

    expect(panel.estado).toBe(E.OCULTO);
    expect(panel.propiedades.pendientes).toBeNull();
  });

  it("la primera vez, un boleto vacío no es noticia: lo apunta y sigue oculto", () => {
    const alCambiar = vi.fn();
    const panel = crearPanel(alCambiar);

    expect(panel.sePuede(T.ENSENAR, { pendientes: 0 })).toBe(false);
    alRecibir(panel, 0);

    expect(panel.estado).toBe(E.OCULTO);
    expect(panel.propiedades.pendientes).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  it("la primera vez, con selecciones, sí: sale a enseñarlas", () => {
    const panel = crearPanel(vi.fn());

    expect(panel.sePuede(T.CONTAR, { pendientes: 3 })).toBe(false);
    alRecibir(panel, 3);

    expect(panel.estado).toBe(E.VISIBLE);
    expect(panel.propiedades.pendientes).toBe(3);
  });

  it("después, cualquier cambio es noticia, también quedarse sin ninguna", () => {
    const panel = crearPanel(vi.fn());
    alRecibir(panel, 0);

    alRecibir(panel, 1);
    expect(panel.estado).toBe(E.VISIBLE);

    panel.ejecutar(T.OCULTAR);
    alRecibir(panel, 0);
    expect(panel.estado).toBe(E.VISIBLE);
    expect(panel.propiedades.pendientes).toBe(0);
  });

  it("al mostrarse, se esconde solo cuando pasa el tiempo", () => {
    const panel = visible();
    expect(panel.estado).toBe(E.VISIBLE);

    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);
    expect(panel.estado).toBe(E.VISIBLE);

    vi.advanceTimersByTime(1);
    expect(panel.estado).toBe(E.OCULTO);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("si se vuelve a mostrar estando a la vista, la cuenta empieza otra vez", () => {
    const panel = visible();
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);

    panel.ejecutar(T.MOSTRAR);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);

    expect(panel.estado).toBe(E.VISIBLE);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("otro cambio con el panel a la vista reinicia la cuenta, y sigue habiendo un solo temporizador", () => {
    const panel = visible();
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);

    alRecibir(panel, 3);

    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);
    expect(panel.estado).toBe(E.VISIBLE);
  });

  it("el jugador lo esconde cuando quiere, y entonces no queda temporizador", () => {
    const panel = visible();

    panel.ejecutar(T.OCULTAR);

    expect(panel.estado).toBe(E.OCULTO);
    expect(vi.getTimerCount()).toBe(0);
    expect(panel.sePuede(T.OCULTAR, undefined)).toBe(false);
  });
});

describe("mientras el jugador está con él", () => {
  it("no se esconde; al dejarlo, la cuenta empieza entera", () => {
    const panel = visible();
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);

    panel.ejecutar(T.ATENDER);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE * 3);
    expect(panel.estado).toBe(E.VISIBLE);

    panel.ejecutar(T.DESATENDER);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE - 1);
    expect(panel.estado).toBe(E.VISIBLE);
    vi.advanceTimersByTime(1);
    expect(panel.estado).toBe(E.OCULTO);
  });

  it("si cambian las selecciones estando atendido, sigue sin esconderse", () => {
    const panel = visible();
    panel.ejecutar(T.ATENDER);

    alRecibir(panel, 3);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE * 3);

    expect(panel.estado).toBe(E.VISIBLE);
  });

  it("al esconderlo a mano deja de estar atendido: la próxima vez se esconderá solo", () => {
    const panel = visible();
    panel.ejecutar(T.ATENDER);
    panel.ejecutar(T.OCULTAR);

    panel.ejecutar(T.MOSTRAR);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE);

    expect(panel.estado).toBe(E.OCULTO);
  });

  it("oculto no se puede atender", () => {
    const panel = crearPanel(vi.fn());

    expect(panel.sePuede(T.ATENDER, undefined)).toBe(false);
    expect(panel.sePuede(T.DESATENDER, undefined)).toBe(false);
  });
});

describe("el aviso al irse", () => {
  it("con selecciones sin validar, sale a avisar aunque estuviera oculto, y no se esconde solo", () => {
    const panel = visible();
    panel.ejecutar(T.OCULTAR);

    panel.ejecutar(T.AVISAR);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE * 3);

    expect(panel.estado).toBe(E.AVISANDO);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("con el boleto vacío no hay nada que avisar", () => {
    const panel = crearPanel(vi.fn());

    expect(panel.sePuede(T.AVISAR, undefined)).toBe(false);
  });

  it("«me quedo»: sigue a la vista y vuelve a contar para esconderse", () => {
    const panel = visible();
    panel.ejecutar(T.AVISAR);

    panel.ejecutar(T.QUEDARSE);

    expect(panel.estado).toBe(E.VISIBLE);
    vi.advanceTimersByTime(MS_PARA_OCULTARSE);
    expect(panel.estado).toBe(E.OCULTO);
  });

  it("«tirar el boleto»: se esconde", () => {
    const panel = visible();
    panel.ejecutar(T.AVISAR);

    panel.ejecutar(T.DESCARTAR);

    expect(panel.estado).toBe(E.OCULTO);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("avisando no se puede esconder con la flecha: hay que responder", () => {
    const panel = visible();
    panel.ejecutar(T.AVISAR);

    expect(panel.sePuede(T.OCULTAR, undefined)).toBe(false);
    expect(panel.sePuede(T.MOSTRAR, undefined)).toBe(false);
  });

  it("si cambian las selecciones mientras avisa, lo apunta sin quitar el aviso", () => {
    const panel = visible();
    panel.ejecutar(T.AVISAR);

    alRecibir(panel, 1);

    expect(panel.estado).toBe(E.AVISANDO);
    expect(panel.propiedades.pendientes).toBe(1);
  });

  it("quedarse y descartar solo valen avisando", () => {
    const panel = visible();

    expect(panel.sePuede(T.QUEDARSE, undefined)).toBe(false);
    expect(panel.sePuede(T.DESCARTAR, undefined)).toBe(false);
  });
});

describe("el boleto validado que sigue colgando", () => {
  it("al validarse cuelga uno; al cortarlo, ninguno; y el panel no se mueve", () => {
    const panel = visible();

    panel.ejecutar(T.COLGAR);
    expect(panel.propiedades.colgados).toBe(1);
    expect(panel.estado).toBe(E.VISIBLE);

    panel.ejecutar(T.DESCOLGAR);
    expect(panel.propiedades.colgados).toBe(0);
    expect(panel.estado).toBe(E.VISIBLE);
  });

  it("también con el panel escondido, y sin arrancar ningún temporizador", () => {
    const panel = crearPanel(vi.fn());

    panel.ejecutar(T.COLGAR);

    expect(panel.estado).toBe(E.OCULTO);
    expect(panel.propiedades.colgados).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("sin ninguno colgando no hay nada que descolgar", () => {
    const panel = visible();

    expect(panel.sePuede(T.DESCOLGAR, undefined)).toBe(false);
  });
});

describe("el final", () => {
  it("DESTRUIR para el temporizador, y después no hace caso a nada", () => {
    const alCambiar = vi.fn();
    const panel = crearPanel(alCambiar);
    panel.ejecutar(T.MOSTRAR);

    panel.ejecutar(T.DESTRUIR);
    alCambiar.mockClear();
    vi.advanceTimersByTime(MS_PARA_OCULTARSE * 2);

    expect(panel.estado).toBe(E.DESTRUIDO);
    expect(alCambiar).not.toHaveBeenCalled();
    expect(panel.sePuede(T.MOSTRAR, undefined)).toBe(false);
    expect(panel.sePuede(T.DESTRUIR, undefined)).toBe(false);
  });
});
