// La lógica del marco: a quién se atiende, qué hay que avisar, con qué cuenta el puesto y
// cuándo se para al operador porque se va con un boleto a medias.
import {
  descartarAviso,
  seleccionarAviso,
  seleccionarElegidas,
  seleccionarGuardados,
  seleccionarJugador,
  seleccionarTextoSaldo,
} from "@apuestas-deportivas/boleto-estado";
import { seleccionarTextoDispositivo } from "@apuestas-deportivas/resguardos-estado";
import { useDispatch, useSelector } from "react-redux";
import { useBlocker } from "react-router";
import { RUTA_RESGUARDOS } from "../rutas";

export function useMarco() {
  const dispatch = useDispatch();
  const jugador = useSelector(seleccionarJugador);
  const textoSaldo = useSelector(seleccionarTextoSaldo);
  const aviso = useSelector(seleccionarAviso);
  const textoDispositivo = useSelector(seleccionarTextoDispositivo);
  const hayBoletoAMedias = useSelector(seleccionarElegidas).length > 0;
  const numeroDeApuestas = useSelector(seleccionarGuardados).length;

  // Ir de un evento a otro no es irse: una combinada se hace justo así. Irse es dejar de
  // apostar: pasar a los resguardos.
  //
  // Lo que la web hace además, pedir confirmación al cerrar la pestaña (beforeunload),
  // aquí no: en Electron eso no pregunta nada, simplemente deja la ventana sin poder
  // cerrarse.
  const bloqueo = useBlocker(
    ({ nextLocation }) =>
      hayBoletoAMedias && nextLocation.pathname === RUTA_RESGUARDOS,
  );

  return {
    nombre: jugador?.nombre ?? "",
    textoSaldo: textoSaldo ?? "—",
    textoResguardos:
      numeroDeApuestas === 0
        ? "Resguardos"
        : `Resguardos (${String(numeroDeApuestas)})`,
    aviso,
    textoDispositivo,
    onDescartarAviso: () => {
      dispatch(descartarAviso());
    },
    saliendo: bloqueo.state === "blocked",
    onQuedarse: () => {
      bloqueo.reset?.();
    },
    // El panel ya ha tirado el boleto: ahora sí se va a donde iba.
    onDescartar: () => {
      bloqueo.proceed?.();
    },
  };
}
