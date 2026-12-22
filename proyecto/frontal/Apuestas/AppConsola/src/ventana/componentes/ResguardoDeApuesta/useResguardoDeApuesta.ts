// El resguardo de una apuesta, enganchado al slice «resguardos».
import {
  emitirResguardo,
  seleccionarResguardoDeApuesta,
  type EstadoConResguardos,
} from "@apuestas-deportivas/resguardos-estado";
import { useDispatch, useSelector } from "react-redux";

export function useResguardoDeApuesta(apuestaId: string) {
  const dispatch = useDispatch();
  const resguardo = useSelector((estado: EstadoConResguardos) =>
    seleccionarResguardoDeApuesta(estado, apuestaId),
  );

  return {
    ...resguardo,
    onEmitir: () => {
      dispatch(emitirResguardo(apuestaId));
    },
  };
}
