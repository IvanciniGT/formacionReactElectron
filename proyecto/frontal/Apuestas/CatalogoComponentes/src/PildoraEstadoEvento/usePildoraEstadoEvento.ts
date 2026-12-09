// La lógica de la píldora: conecta la máquina de estados con React. Le da un sitio donde
// vivir, y le pasa los datos cuando cambian. Lo que se pinta (el texto y su fecha) lo lleva la
// máquina en sus propiedades: aquí solo se saca. No refresca nada por
// su cuenta: cuando el texto tiene que cambiar con la hora, la máquina cambia de estado (o
// de minutos) a su hora exacta, y eso ya repinta.
import { useEffect, useRef, useState } from "react";
import {
  crearPildora,
  HACIA_APLAZADO,
  HACIA_RELOJ,
  MAQUINA_INICIAL,
  situar,
  situarAplazado,
  TransicionPildora as T,
  type DatosPildora,
  type EntradaPildora,
  type Pildora,
} from "./PildoraEstadoEvento.MaquinaEstados";

// Si la máquina no deja hacer la transición que se le propone (ejecutarSiSePuede), el dato
// se ignora y no es un error: o la píldora ya está ahí (llega otra vez «enJuego» estando
// EN_JUEGO), o el dato llega tarde (una respuesta vieja que dice «programado» de un evento
// ya finalizado).
//
// Lo que llega de fuera, a la transición que toca: el mismo papel que alPulsar en el
// contador. La hora del servidor se calcula aquí, una vez, para guarda y efecto.
function alRecibir(pildora: Pildora, entrada: EntradaPildora) {
  if (entrada.estado === "noEncontrado") {
    pildora.ejecutarSiSePuede(T.PERDER);
    return;
  }
  const datos: DatosPildora = entrada;
  const ahoraMs = Date.now() + (datos.desfaseMs ?? 0);
  const recibir = { datos, ahoraMs };
  switch (datos.estado) {
    case "programado": {
      // Al estado que diga el reloj.
      const fechaMs = datos.comienzo.getTime();
      pildora.ejecutarSiSePuede(HACIA_RELOJ[situar(fechaMs, ahoraMs).estado], {
        fechaMs,
        ahoraMs,
        datos,
      });
      break;
    }
    case "enJuego":
      pildora.ejecutarSiSePuede(T.EMPEZAR, recibir);
      break;
    case "interrumpido":
      pildora.ejecutarSiSePuede(T.INTERRUMPIR, recibir);
      break;
    case "finalizado":
      pildora.ejecutarSiSePuede(T.FINALIZAR, recibir);
      break;
    case "aplazado": {
      // Sin fecha, APLAZADO; con fecha, el que diga el día de la fecha nueva.
      const nuevoComienzo = datos.nuevoComienzo ?? null;
      if (nuevoComienzo === null) {
        pildora.ejecutarSiSePuede(T.APLAZAR, recibir);
        break;
      }
      const fechaMs = nuevoComienzo.getTime();
      pildora.ejecutarSiSePuede(
        HACIA_APLAZADO[situarAplazado(fechaMs, ahoraMs)],
        { fechaMs, ahoraMs, datos },
      );
      break;
    }
    case "cancelado":
      pildora.ejecutarSiSePuede(T.CANCELAR, recibir);
      break;
  }
}

export function usePildoraEstadoEvento(entrada: EntradaPildora) {
  // Lo que se pinta. La máquina lo actualiza por alCambiar, y cada cambio es un render.
  const [maquina, setMaquina] = useState(MAQUINA_INICIAL);
  const pildoraRef = useRef<Pildora | null>(null);

  // La máquina vive lo que el componente en el DOM. No puede nacer en un useState: en
  // desarrollo StrictMode desmonta y vuelve a montar con el MISMO estado, y la limpieza la
  // dejaría destruida. Así cada montaje tiene la suya.
  //
  // El DESTRUIDO de la máquina del montaje de prueba sí llega a setMaquina, pero no a la
  // pantalla: StrictMode vuelve a ejecutar después el efecto de los datos, que deja la
  // máquina nueva.
  useEffect(() => {
    const pildora = crearPildora(setMaquina);
    pildoraRef.current = pildora;
    return () => {
      pildoraRef.current = null;
      pildora.ejecutar(T.DESTRUIR);
    };
  }, []);

  // Solo valores primitivos como dependencias: el padre puede dar un Date nuevo en cada
  // render con la misma hora, y eso no es un cambio.
  const { estado } = entrada;
  const encontrado = entrada.estado === "noEncontrado" ? null : entrada;
  const comienzoMs = encontrado?.comienzo.getTime() ?? 0;
  const nuevoComienzoMs = encontrado?.nuevoComienzo?.getTime() ?? null;
  const desfaseMs = encontrado?.desfaseMs ?? 0;

  useEffect(() => {
    // El efecto de arriba, que va antes, ya la ha creado: el if es para el tipo.
    const pildora = pildoraRef.current;
    if (pildora === null) {
      return;
    }
    alRecibir(
      pildora,
      estado === "noEncontrado"
        ? { estado }
        : {
            estado,
            comienzo: new Date(comienzoMs),
            nuevoComienzo:
              nuevoComienzoMs === null ? null : new Date(nuevoComienzoMs),
            desfaseMs,
          },
    );
  }, [estado, comienzoMs, nuevoComienzoMs, desfaseMs]);

  return {
    estado: maquina.estado,
    texto: maquina.propiedades.texto,
    fecha: maquina.propiedades.fecha?.toISOString() ?? null,
  };
}
