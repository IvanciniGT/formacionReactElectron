// Las apuestas hechas, la última la primera: las que traía el jugador del servidor y las
// que ha ido haciendo.
import { seleccionarGuardados } from "@apuestas-deportivas/boleto-estado";
import { useSelector } from "react-redux";

const formatoFecha = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function usePaginaMisApuestas() {
  const guardados = useSelector(seleccionarGuardados);

  return {
    vacio: guardados.length === 0,
    apuestas: guardados.map((apuesta) => ({
      id: apuesta.id,
      apuesta,
      cuando: formatoFecha.format(new Date(apuesta.instanteMs)),
    })),
  };
}
