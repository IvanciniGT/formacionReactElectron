// La lógica del botón: conecta la máquina de estados con React. Le pasa los datos cuando
// cambian, decide qué hace una pulsación y deja listo lo que se pinta.
import { useState } from "react";
import {
  alRecibir,
  EstadoSeleccion,
  MAQUINA_INICIAL,
  type DatosSeleccion,
} from "./BotonSeleccion.MaquinaEstados";

// Los textos: todo lo que el jugador lee además de la descripción y la cuota. Uno por
// estado, como en la píldora; vacío donde el aspecto ya lo dice todo.
const ETIQUETA: Readonly<Record<EstadoSeleccion, string>> = {
  [EstadoSeleccion.SIN_DATOS]: "",
  [EstadoSeleccion.LIBRE]: "",
  [EstadoSeleccion.ELEGIDA]: "",
  [EstadoSeleccion.BLOQUEADA]: "",
  [EstadoSeleccion.SUSPENDIDA]: "Suspendida",
  [EstadoSeleccion.SUSPENDIDA_ELEGIDA]: "Suspendida",
  [EstadoSeleccion.PENDIENTE]: "Pendiente",
  [EstadoSeleccion.GANADORA]: "Ganadora",
  [EstadoSeleccion.PERDEDORA]: "Perdedora",
  [EstadoSeleccion.ANULADA]: "Anulada",
};

// Al pasar por encima: por qué está así, sobre todo cuando no se puede pulsar.
const AYUDA: Readonly<Record<EstadoSeleccion, string>> = {
  [EstadoSeleccion.SIN_DATOS]: "",
  [EstadoSeleccion.LIBRE]: "Añadir al boleto",
  [EstadoSeleccion.ELEGIDA]: "Quitar del boleto",
  [EstadoSeleccion.BLOQUEADA]:
    "No se pueden elegir todas las selecciones de un mercado",
  [EstadoSeleccion.SUSPENDIDA]: "Mercado suspendido: ahora no se puede apostar",
  [EstadoSeleccion.SUSPENDIDA_ELEGIDA]:
    "Mercado suspendido. Pulsa para quitarla del boleto",
  [EstadoSeleccion.PENDIENTE]: "Mercado cerrado: falta saber el resultado",
  [EstadoSeleccion.GANADORA]: "Ha ganado",
  [EstadoSeleccion.PERDEDORA]: "Ha perdido",
  [EstadoSeleccion.ANULADA]: "Anulada: se devuelve lo apostado",
};

const formatoCuota = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface AvisosBotonSeleccion {
  // Se ha pulsado para añadirla al boleto, o para quitarla. El botón no se marca solo: lo
  // marca quien lleva el boleto, devolviéndole elegida.
  readonly onElegir?: (() => void) | undefined;
  readonly onQuitar?: (() => void) | undefined;
}

export function useBotonSeleccion(
  datos: DatosSeleccion,
  { onElegir, onQuitar }: AvisosBotonSeleccion,
) {
  // Ya con los datos desde el primer render: así no hay un fotograma vacío.
  const [maquina, setMaquina] = useState(() =>
    alRecibir(MAQUINA_INICIAL, datos),
  );
  // La primera cuota que se ha visto: si la de ahora es otra, ha cambiado delante del
  // jugador, y eso se hace notar.
  const [cuotaDelPrincipio] = useState(datos.cuota);

  // Los datos, en un texto: el padre puede dar un objeto nuevo en cada render con lo mismo,
  // y eso no es un cambio. Si cambian, la transición se hace aquí mismo, durante el render,
  // y no en un efecto: es lo que recomienda React para ajustar el estado cuando cambian las
  // props (react.dev, «You Might Not Need an Effect»), y se ahorra un render.
  const clave = JSON.stringify(datos);
  const [claveAnterior, setClaveAnterior] = useState(clave);
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setMaquina(alRecibir(maquina, datos));
  }

  const { estado, propiedades } = maquina;

  // Qué hace una pulsación en cada estado, como alPulsar en el contador. En los demás el
  // botón está deshabilitado y no llega a pulsarse.
  const alPulsar = () => {
    switch (estado) {
      case EstadoSeleccion.LIBRE:
        onElegir?.();
        break;
      case EstadoSeleccion.ELEGIDA:
      case EstadoSeleccion.SUSPENDIDA_ELEGIDA:
        onQuitar?.();
        break;
      default:
        break;
    }
  };

  return {
    estado,
    descripcion: propiedades.descripcion ?? "",
    cuota:
      propiedades.cuota === null ? "" : formatoCuota.format(propiedades.cuota),
    tendencia: propiedades.tendencia,
    apostada: propiedades.apostada,
    etiqueta: ETIQUETA[estado],
    ayuda: AYUDA[estado],
    pulsable:
      estado === EstadoSeleccion.LIBRE ||
      estado === EstadoSeleccion.ELEGIDA ||
      estado === EstadoSeleccion.SUSPENDIDA_ELEGIDA,
    marcada:
      estado === EstadoSeleccion.ELEGIDA ||
      estado === EstadoSeleccion.SUSPENDIDA_ELEGIDA,
    cambiada: propiedades.cuota !== cuotaDelPrincipio,
    alPulsar,
  };
}
