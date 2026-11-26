// Pruebas de la máquina de estados del contador, sin React: si la máquina está bien, el
// componente solo tiene que pintarla.
//
// Relojes falsos porque el contador avanza con setInterval: así cada tic se provoca a mano
// con advanceTimersByTime y la prueba no depende de cuánto tarde la máquina en ejecutarse.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearContador,
  EstadoContador,
  PROPIEDADES_INICIALES,
  TransicionContador,
  type Contador,
  type MaquinaInternaDeEstados,
  type ParametrosIniciarConteo,
} from "./Contador.MaquinaEstados";

const INTERVALO_MS = 100;

function parametros(cambios: Partial<ParametrosIniciarConteo> = {}): ParametrosIniciarConteo {
  return { limiteMaximo: 10, incremento: 3, intervaloDeIncrementoMs: INTERVALO_MS, ...cambios };
}

function avanzarTics(tics: number) {
  vi.advanceTimersByTime(tics * INTERVALO_MS);
}

// Comprueba que una transición no permitida falla Y deja el contador como estaba: lanzar
// el error pero cambiar algo por el camino sería igual de grave.
function esperarRechazo(contador: Contador, accion: () => void, mensaje: RegExp) {
  const estadoAntes      = contador.estado;
  const propiedadesAntes = contador.propiedades;
  expect(accion).toThrow(mensaje);
  expect(contador.estado).toBe(estadoAntes);
  expect(contador.propiedades).toBe(propiedadesAntes);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("al crearse", () => {
  it("espera, con todas las propiedades sin valor", () => {
    const contador = crearContador(() => {});

    expect(contador.estado).toBe(EstadoContador.ESPERANDO);
    expect(contador.propiedades).toEqual(PROPIEDADES_INICIALES);
  });
});

describe("iniciarConteo", () => {
  it("pasa a CONTANDO desde 0 con los datos recibidos y avisa", () => {
    const onConteoIniciado = vi.fn();
    const contador = crearContador(() => {});

    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onConteoIniciado }));

    expect(contador.estado).toBe(EstadoContador.CONTANDO);
    expect(contador.propiedades).toMatchObject({
      valorActual:             0,
      limiteMaximo:            10,
      incremento:              3,
      intervaloDeIncrementoMs: INTERVALO_MS,
    });
    expect(onConteoIniciado).toHaveBeenCalledOnce();
  });

  it.each([
    ["límite máximo a 0",      { limiteMaximo: 0 }],
    ["incremento a 0",         { incremento: 0 }],
    ["intervalo a 0",          { intervaloDeIncrementoMs: 0 }],
    ["límite máximo negativo", { limiteMaximo: -5 }],
  ])("la guarda rechaza un %s", (_caso, cambios) => {
    const onConteoIniciado = vi.fn();
    const contador = crearContador(() => {});

    esperarRechazo(
      contador,
      () => contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ ...cambios, onConteoIniciado })),
      /guarda/,
    );
    // La guarda va antes que el efecto: si no, quedaría un temporizador suelto contando.
    expect(vi.getTimerCount()).toBe(0);
    expect(onConteoIniciado).not.toHaveBeenCalled();
  });
});

describe("contando", () => {
  it("suma el incremento en cada tic y avisa con el valor nuevo", () => {
    const onValorActualIncrementado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onValorActualIncrementado }));

    avanzarTics(2);

    expect(contador.propiedades.valorActual).toBe(6);
    expect(onValorActualIncrementado.mock.calls).toEqual([[3], [6]]);
  });

  it("no pasa del límite aunque el incremento no lo divida, y acaba solo", () => {
    const onValorActualIncrementado = vi.fn();
    const onConteoFinalizado        = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(
      TransicionContador.INICIAR_CONTEO,
      parametros({ limiteMaximo: 10, incremento: 3, onValorActualIncrementado, onConteoFinalizado }),
    );

    avanzarTics(4);

    expect(onValorActualIncrementado.mock.calls).toEqual([[3], [6], [9], [10]]);
    expect(contador.estado).toBe(EstadoContador.ACABADO);
    expect(contador.propiedades.valorActual).toBe(10);
    expect(onConteoFinalizado).toHaveBeenCalledOnce();
  });

  it("al acabar para el temporizador y deja de contar", () => {
    const onValorActualIncrementado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(
      TransicionContador.INICIAR_CONTEO,
      parametros({ limiteMaximo: 2, incremento: 1, onValorActualIncrementado }),
    );

    avanzarTics(10);

    expect(vi.getTimerCount()).toBe(0);
    expect(contador.propiedades.temporizadorDeIncremento).toBeNull();
    expect(onValorActualIncrementado).toHaveBeenCalledTimes(2);
  });
});

describe("pausarConteo y reanudarConteo", () => {
  it("al pausar se congela el valor y avisa", () => {
    const onConteoPausado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onConteoPausado }));
    avanzarTics(1);

    contador.ejecutar(TransicionContador.PAUSAR_CONTEO);
    avanzarTics(5);

    expect(contador.estado).toBe(EstadoContador.PAUSADO);
    expect(contador.propiedades.valorActual).toBe(3);
    expect(vi.getTimerCount()).toBe(0);
    expect(onConteoPausado).toHaveBeenCalledOnce();
  });

  it("al reanudar sigue desde donde se quedó y avisa", () => {
    const onConteoReanudado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onConteoReanudado }));
    avanzarTics(1);
    contador.ejecutar(TransicionContador.PAUSAR_CONTEO);

    contador.ejecutar(TransicionContador.REANUDAR_CONTEO);
    avanzarTics(1);

    expect(contador.estado).toBe(EstadoContador.CONTANDO);
    expect(contador.propiedades.valorActual).toBe(6);
    expect(onConteoReanudado).toHaveBeenCalledOnce();
  });
});

describe("reiniciarConteo", () => {
  it("vuelve a ESPERANDO con las propiedades iniciales y avisa a quien escuchaba", () => {
    const onConteoReiniciado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(
      TransicionContador.INICIAR_CONTEO,
      parametros({ limiteMaximo: 1, incremento: 1, onConteoReiniciado }),
    );
    avanzarTics(1);

    contador.ejecutar(TransicionContador.REINICIAR_CONTEO);

    expect(contador.estado).toBe(EstadoContador.ESPERANDO);
    expect(contador.propiedades).toEqual(PROPIEDADES_INICIALES);
    expect(onConteoReiniciado).toHaveBeenCalledOnce();
  });

  it("después de reiniciar se puede volver a contar", () => {
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ limiteMaximo: 1, incremento: 1 }));
    avanzarTics(1);
    contador.ejecutar(TransicionContador.REINICIAR_CONTEO);

    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros());
    avanzarTics(1);

    expect(contador.estado).toBe(EstadoContador.CONTANDO);
    expect(contador.propiedades.valorActual).toBe(3);
  });
});

describe("transiciones no permitidas", () => {
  it("desde ESPERANDO no se puede pausar, reanudar, reiniciar ni finalizar", () => {
    const contador = crearContador(() => {});

    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.PAUSAR_CONTEO),   /desde ESPERANDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.REANUDAR_CONTEO), /desde ESPERANDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.REINICIAR_CONTEO), /desde ESPERANDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.FINALIZAR_CONTEO), /desde ESPERANDO/);
  });

  it("contando no se puede volver a iniciar, ni reanudar, ni reiniciar", () => {
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros());

    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros()), /desde CONTANDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.REANUDAR_CONTEO),  /desde CONTANDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.REINICIAR_CONTEO), /desde CONTANDO/);
  });

  it("contando no se puede finalizar a mano antes de llegar al límite", () => {
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros());

    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.FINALIZAR_CONTEO), /guarda/);
  });

  it("acabado no se puede pausar", () => {
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ limiteMaximo: 1, incremento: 1 }));
    avanzarTics(1);

    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.PAUSAR_CONTEO), /desde ACABADO/);
  });

  it("después de un rechazo la máquina sigue funcionando", () => {
    const contador = crearContador(() => {});
    expect(() => contador.ejecutar(TransicionContador.PAUSAR_CONTEO)).toThrow();

    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros());

    expect(contador.estado).toBe(EstadoContador.CONTANDO);
  });
});

describe("destruirConteo", () => {
  // Cada caso deja el contador en un estado distinto, para comprobar que origen null de
  // verdad vale desde todos.
  const LLEVAR_A: Record<Exclude<EstadoContador, EstadoContador.DESTRUIDO>, (contador: Contador) => void> = {
    [EstadoContador.ESPERANDO]: () => {},
    [EstadoContador.CONTANDO]:  (c) => c.ejecutar(TransicionContador.INICIAR_CONTEO, parametros()),
    [EstadoContador.PAUSADO]:   (c) => {
      c.ejecutar(TransicionContador.INICIAR_CONTEO, parametros());
      c.ejecutar(TransicionContador.PAUSAR_CONTEO);
    },
    [EstadoContador.ACABADO]:   (c) => {
      c.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ limiteMaximo: 1, incremento: 1 }));
      avanzarTics(1);
    },
  };

  it.each(Object.entries(LLEVAR_A))("se puede destruir desde %s", (estado, llevar) => {
    const contador = crearContador(() => {});
    llevar(contador);
    // Que la preparación ha dejado el contador donde dice; si no, la prueba no prueba nada.
    expect(contador.estado).toBe(estado);

    contador.ejecutar(TransicionContador.DESTRUIR_CONTEO);

    expect(contador.estado).toBe(EstadoContador.DESTRUIDO);
  });

  it("avisa a quien escuchaba", () => {
    const onConteoDestruido = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onConteoDestruido }));

    contador.ejecutar(TransicionContador.DESTRUIR_CONTEO);

    expect(onConteoDestruido).toHaveBeenCalledOnce();
  });

  it("contando, para el temporizador y deja de contar", () => {
    const onValorActualIncrementado = vi.fn();
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ onValorActualIncrementado }));
    avanzarTics(1);

    contador.ejecutar(TransicionContador.DESTRUIR_CONTEO);
    avanzarTics(5);

    expect(vi.getTimerCount()).toBe(0);
    expect(contador.propiedades.temporizadorDeIncremento).toBeNull();
    expect(onValorActualIncrementado).toHaveBeenCalledOnce();
  });

  it("es final: después no se puede hacer nada, ni volver a destruir", () => {
    const contador = crearContador(() => {});
    contador.ejecutar(TransicionContador.DESTRUIR_CONTEO);

    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros()), /desde DESTRUIDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.REINICIAR_CONTEO), /desde DESTRUIDO/);
    esperarRechazo(contador, () => contador.ejecutar(TransicionContador.DESTRUIR_CONTEO),  /guarda/);
  });
});

describe("alCambiar", () => {
  it("recibe la máquina después de cada transición, también las que dispara ella sola", () => {
    const vistas: MaquinaInternaDeEstados[] = [];
    const contador = crearContador((maquina) => vistas.push(maquina));

    contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros({ limiteMaximo: 2, incremento: 1 }));
    avanzarTics(2);

    expect(vistas.map((m) => [m.estado, m.propiedades.valorActual])).toEqual([
      [EstadoContador.CONTANDO, 0],
      [EstadoContador.CONTANDO, 1],
      [EstadoContador.CONTANDO, 2],
      [EstadoContador.ACABADO,  2],
    ]);
  });
});
