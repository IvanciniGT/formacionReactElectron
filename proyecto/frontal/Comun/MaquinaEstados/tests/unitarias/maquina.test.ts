// La máquina genérica con una de juguete: un semáforo que cuenta sus cambios. Lo que se
// prueba es la lógica (origen, guarda, destino, efecto, disparar), no el semáforo.
import { expect } from "chai";
import {
  crearMaquina,
  exigir,
  sePuede,
  transicionar,
  type DispararTransicion,
  type MaquinaInternaDeEstados,
  type Transicion,
} from "../../src/index.js";

type Estado = "ROJO" | "VERDE" | "APAGADO";
interface Propiedades {
  readonly cambios: number;
  readonly ultimoDestino: Estado | null;
}
type T<P> = Transicion<Estado, Propiedades, P>;
type M = MaquinaInternaDeEstados<Estado, Propiedades>;

const INICIAL: M = {
  estado: "ROJO",
  propiedades: { cambios: 0, ultimoDestino: null },
};

const contar: T<unknown>["efecto"] = ({ maquina, destino }) => ({
  cambios: maquina.propiedades.cambios + 1,
  ultimoDestino: destino,
});

const ABRIR: T<void> = {
  nombre: "abrir",
  origen: ["ROJO"],
  destino: "VERDE",
  guarda: () => true,
  efecto: contar,
};
// Con parámetros, y una guarda que los mira.
const CERRAR: T<{ readonly hayCoches: boolean }> = {
  nombre: "cerrar",
  origen: ["VERDE"],
  destino: "ROJO",
  guarda: ({ parametros }) => !parametros.hayCoches,
  efecto: contar,
};
// Desde cualquiera (origen null).
const APAGAR: T<void> = {
  nombre: "apagar",
  origen: null,
  destino: "APAGADO",
  guarda: ({ maquina }) => maquina.estado !== "APAGADO",
  efecto: contar,
};
// Desde varios, y sin cambiar de estado (destino null).
const ANOTAR: T<void> = {
  nombre: "anotar",
  origen: ["ROJO", "VERDE"],
  destino: null,
  guarda: () => true,
  efecto: contar,
};
// Su efecto dispara otra, más tarde.
const ABRIR_Y_CERRAR_LUEGO: T<{ readonly luego: (f: () => void) => void }> = {
  nombre: "abrirYCerrarLuego",
  origen: ["ROJO"],
  destino: "VERDE",
  guarda: () => true,
  efecto: (contexto) => {
    contexto.parametros.luego(() => {
      contexto.disparar(CERRAR, { hayCoches: false });
    });
    return contar(contexto);
  },
};

const sinDisparar: DispararTransicion<Estado, Propiedades> = () => {
  throw new Error("no debía disparar");
};

describe("sePuede", () => {
  it("mira el origen: solo desde los estados de la lista", () => {
    expect(sePuede(INICIAL, ABRIR, undefined)).to.equal(true);
    expect(sePuede({ ...INICIAL, estado: "VERDE" }, ABRIR, undefined)).to.equal(
      false,
    );
  });

  it("origen null vale desde cualquiera, y entonces decide la guarda", () => {
    expect(sePuede(INICIAL, APAGAR, undefined)).to.equal(true);
    expect(
      sePuede({ ...INICIAL, estado: "APAGADO" }, APAGAR, undefined),
    ).to.equal(false);
  });

  it("la guarda recibe los parámetros", () => {
    const verde: M = { ...INICIAL, estado: "VERDE" };
    expect(sePuede(verde, CERRAR, { hayCoches: false })).to.equal(true);
    expect(sePuede(verde, CERRAR, { hayCoches: true })).to.equal(false);
  });
});

describe("transicionar", () => {
  it("devuelve la máquina nueva, con el destino y lo que deja el efecto, sin tocar la anterior", () => {
    const nueva = transicionar(INICIAL, ABRIR, undefined, sinDisparar);

    expect(nueva).to.deep.equal({
      estado: "VERDE",
      propiedades: { cambios: 1, ultimoDestino: "VERDE" },
    });
    expect(INICIAL.propiedades.cambios).to.equal(0);
  });

  it("lanza si el origen no vale, diciendo cuál y desde dónde", () => {
    expect(() =>
      transicionar(
        { ...INICIAL, estado: "VERDE" },
        ABRIR,
        undefined,
        sinDisparar,
      ),
    ).to.throw("abrir no se puede hacer desde VERDE");
  });

  it("lanza si la guarda no deja", () => {
    expect(() =>
      transicionar(
        { ...INICIAL, estado: "VERDE" },
        CERRAR,
        { hayCoches: true },
        sinDisparar,
      ),
    ).to.throw("cerrar no se puede hacer desde VERDE");
  });

  it("destino null: se queda en el estado en que estaba, y el efecto lo sabe", () => {
    const verde: M = { ...INICIAL, estado: "VERDE" };

    expect(transicionar(verde, ANOTAR, undefined, sinDisparar)).to.deep.equal({
      estado: "VERDE",
      propiedades: { cambios: 1, ultimoDestino: "VERDE" },
    });
    expect(
      transicionar(INICIAL, ANOTAR, undefined, sinDisparar).estado,
    ).to.equal("ROJO");
  });
});

describe("crearMaquina", () => {
  it("recuerda la actual y avisa de cada cambio", () => {
    const avisos: M[] = [];
    const maquina = crearMaquina(INICIAL, (m) => avisos.push(m));

    maquina.ejecutar(ABRIR);
    maquina.ejecutar(CERRAR, { hayCoches: false });

    expect(maquina.estado).to.equal("ROJO");
    expect(maquina.propiedades.cambios).to.equal(2);
    expect(avisos.map((m) => m.estado)).to.deep.equal(["VERDE", "ROJO"]);
  });

  it("ejecutar lanza si no se puede, y no avisa ni cambia", () => {
    const avisos: M[] = [];
    const maquina = crearMaquina(INICIAL, (m) => avisos.push(m));

    expect(() => {
      maquina.ejecutar(CERRAR, { hayCoches: false });
    }).to.throw("cerrar no se puede hacer desde ROJO");
    expect(maquina.estado).to.equal("ROJO");
    expect(avisos).to.have.length(0);
  });

  it("sePuede pregunta sin ejecutar", () => {
    const maquina = crearMaquina(INICIAL, () => undefined);

    expect(maquina.sePuede(ABRIR, undefined)).to.equal(true);
    expect(maquina.sePuede(CERRAR, { hayCoches: false })).to.equal(false);
    expect(maquina.estado).to.equal("ROJO");
  });

  it("ejecutarSiSePuede: la que se puede la ejecuta; la que no, ni lanza ni avisa", () => {
    const avisos: M[] = [];
    const maquina = crearMaquina(INICIAL, (m) => avisos.push(m));

    maquina.ejecutarSiSePuede(CERRAR, { hayCoches: false });
    expect(avisos).to.have.length(0);

    maquina.ejecutarSiSePuede(ABRIR);
    expect(maquina.estado).to.equal("VERDE");
    expect(avisos).to.have.length(1);
  });

  it("un efecto puede disparar otra transición más tarde, sobre la máquina de entonces", () => {
    const pendientes: (() => void)[] = [];
    const maquina = crearMaquina(INICIAL, () => undefined);

    maquina.ejecutar(ABRIR_Y_CERRAR_LUEGO, {
      luego: (f) => pendientes.push(f),
    });
    expect(maquina.estado).to.equal("VERDE");

    pendientes.forEach((f) => {
      f();
    });

    expect(maquina.estado).to.equal("ROJO");
    expect(maquina.propiedades.cambios).to.equal(2);
  });
});

describe("exigir", () => {
  it("devuelve el valor si está", () => {
    expect(exigir(5, "el número")).to.equal(5);
  });

  it("lanza si es null, diciendo qué falta", () => {
    expect(() => exigir(null, "el número")).to.throw("Falta el número");
  });
});
