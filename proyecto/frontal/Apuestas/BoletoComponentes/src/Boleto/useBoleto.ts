// La lógica del boleto: conecta su máquina con React. Le da un sitio donde vivir, le pasa
// las líneas y el importe cuando cambian y las pulsaciones, y saca de sus propiedades lo que se pinta.
// Ni cuentas, ni textos, ni decisiones: todo eso lo deja hecho la máquina.
import { useEffect, useRef, useState } from "react";
import {
  alCortar,
  alRecibir,
  crearBoleto,
  EstadoBoleto,
  maquinaCon,
  TransicionBoleto as T,
  type Apuesta,
  type Boleto,
  type ParametrosDatos,
} from "./Boleto.MaquinaEstados";

export interface AvisosBoleto {
  // Se ha pulsado la × de una línea. El boleto no la quita: la quita quien lleva las
  // selecciones, y se lo devuelve en lineas.
  readonly onQuitar?: ((seleccionId: string) => void) | undefined;
  // Se ha pulsado + o −. El boleto no cambia el importe: lo cambia quien lo lleva, y se lo
  // devuelve en importe.
  readonly onSubirImporte?: (() => void) | undefined;
  readonly onBajarImporte?: (() => void) | undefined;
  // El boleto se ha validado: esto es lo que se apuesta.
  readonly onValidar?: ((apuesta: Apuesta) => void) | undefined;
  // El boleto validado se ha cortado: queda uno nuevo, y el cortado hay que guardarlo.
  readonly onCortar?: (() => void) | undefined;
}

export function useBoleto(datos: ParametrosDatos, avisos: AvisosBoleto) {
  // Lo que se pinta. Con los datos desde el primer render: así no hay un fotograma vacío.
  const [maquina, setMaquina] = useState(() => maquinaCon(datos));
  const boletoRef = useRef<Boleto | null>(null);

  // Lo último que ha dicho el padre, para cuando lo necesita algo que ocurre más tarde (el
  // temporizador que valida, cortar el boleto).
  const avisosRef = useRef(avisos);
  const datosRef = useRef(datos);
  useEffect(() => {
    avisosRef.current = avisos;
    datosRef.current = datos;
  });

  // La máquina vive lo que el componente en el DOM, y nace en un efecto y no en un
  // useState por lo mismo que la de la píldora: StrictMode desmonta y vuelve a montar con
  // el mismo estado, y la limpieza la dejaría destruida.
  useEffect(() => {
    const boleto = crearBoleto(setMaquina);
    boletoRef.current = boleto;
    return () => {
      boletoRef.current = null;
      boleto.ejecutar(T.DESTRUIR);
    };
  }, []);

  // Los datos, en un texto: el padre puede dar una lista nueva en cada render con lo
  // mismo, y eso no es un cambio.
  const clave = JSON.stringify(datos);
  useEffect(() => {
    if (boletoRef.current !== null) {
      alRecibir(boletoRef.current, datosRef.current);
    }
  }, [clave]);

  // A quién avisa la máquina al validar: al onValidar que haya entonces, no al de ahora.
  const aQuienAvisar = {
    alValidar: (apuesta: Apuesta) => {
      avisosRef.current.onValidar?.(apuesta);
    },
  };

  const { estado, propiedades } = maquina;
  return {
    estado,
    tipo: propiedades.tipo,
    vacio: propiedades.lineas.length === 0,
    lineas: propiedades.lineas,
    // Las líneas llevan su × hasta que el boleto está validado. También con el botón de
    // validar pulsado: si se quitaran entonces, las líneas encogerían y el botón se
    // escaparía de debajo del dedo, que es lo mismo que soltarlo.
    quitable: estado !== EstadoBoleto.VALIDADO,
    alQuitar: (seleccionId: string) => {
      avisosRef.current.onQuitar?.(seleccionId);
    },
    textoTipo: propiedades.textoTipo,
    cuotaTotal: propiedades.textoCuotaTotal,
    importe: propiedades.textoImporte,
    puedeBajar: propiedades.puedeBajar,
    puedeSubir: propiedades.puedeSubir,
    alBajar: () => {
      avisosRef.current.onBajarImporte?.();
    },
    alSubir: () => {
      avisosRef.current.onSubirImporte?.();
    },
    totalApostado: propiedades.textoTotalApostado,
    etiquetaGanancia: propiedades.etiquetaGanancia,
    ganancia: propiedades.textoGanancia,
    textoValidar: propiedades.textoValidar,
    cortes: propiedades.cortes,
    // El sello se ve bajando mientras se mantiene pulsado, y puesto cuando está validado.
    sello:
      estado === EstadoBoleto.VALIDANDO
        ? ("bajando" as const)
        : estado === EstadoBoleto.VALIDADO
          ? ("puesto" as const)
          : null,
    validado: estado === EstadoBoleto.VALIDADO,
    validable:
      estado === EstadoBoleto.ABIERTO || estado === EstadoBoleto.VALIDANDO,
    alPulsar: () => {
      boletoRef.current?.ejecutarSiSePuede(T.PULSAR, aQuienAvisar);
    },
    alSoltar: () => {
      boletoRef.current?.ejecutarSiSePuede(T.SOLTAR);
    },
    // Con el teclado no se mantiene pulsado: Intro o espacio validan en el acto.
    alValidarYa: () => {
      boletoRef.current?.ejecutarSiSePuede(T.VALIDAR, aQuienAvisar);
    },
    // Cortar deja un boleto nuevo, y se le dan las selecciones que haya ahora fuera.
    alCortar: () => {
      if (boletoRef.current !== null) {
        alCortar(boletoRef.current, {
          ...datosRef.current,
          alCortar: () => {
            avisosRef.current.onCortar?.();
          },
        });
      }
    },
  };
}
