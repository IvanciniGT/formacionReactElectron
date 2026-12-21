// La lógica del marco: quién es el jugador, qué hay que avisarle y cuándo se le para
// porque se va con el boleto a medias.
import {
  descartarAviso,
  seleccionarAviso,
  seleccionarElegidas,
  seleccionarGuardados,
  seleccionarJugador,
  seleccionarTextoSaldo,
} from "@apuestas-deportivas/boleto-estado";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useBlocker } from "react-router";
import { RUTA_APUESTAS } from "../rutas";

export function useMarco() {
  const dispatch = useDispatch();
  const jugador = useSelector(seleccionarJugador);
  const textoSaldo = useSelector(seleccionarTextoSaldo);
  const aviso = useSelector(seleccionarAviso);
  const hayBoletoAMedias = useSelector(seleccionarElegidas).length > 0;
  const numeroDeApuestas = useSelector(seleccionarGuardados).length;

  // Ir de un evento a otro no es irse: una combinada se hace justo así, y el boleto va
  // con el jugador. Irse es dejar de apostar: pasar a ver sus apuestas.
  const bloqueo = useBlocker(
    ({ nextLocation }) =>
      hayBoletoAMedias && nextLocation.pathname === RUTA_APUESTAS,
  );

  // Y cerrar la pestaña o recargar: ahí solo se puede pedir al navegador que pregunte.
  useEffect(() => {
    if (!hayBoletoAMedias) return;
    const preguntar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
    };
    window.addEventListener("beforeunload", preguntar);
    return () => {
      window.removeEventListener("beforeunload", preguntar);
    };
  }, [hayBoletoAMedias]);

  return {
    nombre: jugador?.nombre ?? "",
    textoSaldo: textoSaldo ?? "—",
    textoApuestas:
      numeroDeApuestas === 0
        ? "Mis apuestas"
        : `Mis apuestas (${String(numeroDeApuestas)})`,
    aviso,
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
