// La lógica del componente: conecta la máquina de estados con React. La máquina no sabe
// nada de React; aquí solo se le da un sitio donde vivir y una forma de avisar al render.
import { useEffect, useRef, useState } from "react";
import {
  crearContador,
  EstadoContador,
  MAQUINA_INICIAL,
  TransicionContador,
  type Contador,
  type ParametrosIniciarConteo,
} from "./Contador.MaquinaEstados";

// Record y no un switch: si mañana hay un estado nuevo, esto deja de compilar hasta que
// alguien decida qué pone el botón en él.
const TEXTO_DEL_BOTON: Record<EstadoContador, string> = {
  [EstadoContador.ESPERANDO]: "Empezar",
  [EstadoContador.CONTANDO]:  "Pausar",
  [EstadoContador.PAUSADO]:   "Seguir",
  [EstadoContador.ACABADO]:   "Reiniciar",
  [EstadoContador.DESTRUIDO]: "Destruido",
};

export function useContadorMaquinaEstados(parametros: ParametrosIniciarConteo) {
  // Lo que se pinta. La máquina lo actualiza por alCambiar, y cada cambio es un render.
  const [maquina, setMaquina] = useState(MAQUINA_INICIAL);
  // Una ref y no un estado: cambiar de máquina no tiene nada que pintar, lo que se pinta
  // llega por setMaquina.
  const contadorRef = useRef<Contador | null>(null);

  // La máquina vive lo que vive el componente en el DOM: nace al montarse y se destruye al
  // salir. No puede nacer en un useState, porque en desarrollo StrictMode desmonta y
  // vuelve a montar con el MISMO estado: la limpieza destruiría esa máquina y el
  // componente se quedaría con una máquina muerta. Así, cada montaje tiene la suya.
  useEffect(() => {
    const contador = crearContador((nueva) => {
      // Solo la máquina vigente puede pintar. Sin esto, el DESTRUIDO de la máquina del
      // montaje de prueba de StrictMode llegaría al render cuando ya hay otra viva.
      if (contadorRef.current === contador) {
        setMaquina(nueva);
      }
    });
    contadorRef.current = contador;
    return () => {
      contadorRef.current = null;
      contador.ejecutar(TransicionContador.DESTRUIR_CONTEO);
    };
  }, []);

  // La lógica del clic de dia8.md: el mismo botón hace una cosa distinta según el estado.
  // Se lee contador.estado, el de ahora mismo, y no maquina.estado, que es el del último
  // render y podría ir un tic por detrás.
  function alPulsar() {
    const contador = contadorRef.current;
    if (contador === null) {
      return;
    }
    switch (contador.estado) {
      case EstadoContador.ESPERANDO:
        // Los parámetros se leen al empezar, no al montar: si el padre cambia el límite
        // mientras espera, se cuenta hasta el nuevo.
        contador.ejecutar(TransicionContador.INICIAR_CONTEO, parametros);
        break;
      case EstadoContador.CONTANDO:
        contador.ejecutar(TransicionContador.PAUSAR_CONTEO);
        break;
      case EstadoContador.PAUSADO:
        contador.ejecutar(TransicionContador.REANUDAR_CONTEO);
        break;
      case EstadoContador.ACABADO:
        contador.ejecutar(TransicionContador.REINICIAR_CONTEO);
        break;
      case EstadoContador.DESTRUIDO:
        // Estado final: el botón está deshabilitado y no hay nada que hacer.
        break;
    }
  }

  return {
    estado:        maquina.estado,
    // En ESPERANDO el valor es null; el contador muestra 0 y el límite que tendrá al empezar.
    valorActual:   maquina.propiedades.valorActual ?? 0,
    limiteMaximo:  maquina.propiedades.limiteMaximo ?? parametros.limiteMaximo,
    textoDelBoton: TEXTO_DEL_BOTON[maquina.estado],
    sePuedePulsar: maquina.estado !== EstadoContador.DESTRUIDO,
    alPulsar,
  };
}
