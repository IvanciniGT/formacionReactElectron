// Une la tarjeta de un mercado con el slice «boleto»: de él salen lo elegido y lo apostado,
// y a él van las pulsaciones. Aquí no se decide nada: si una selección entra en el boleto,
// y con qué línea, lo decide el efecto de boleto-estado, mirando el catálogo.
import {
  elegirSeleccionDeMercado,
  quitarSeleccion,
  seleccionarApostadas,
  seleccionarElegidas,
} from "@apuestas-deportivas/boleto-estado";
import { useDispatch, useSelector } from "react-redux";

export function useTarjetaMercadoConBoleto(mercadoId: string) {
  const dispatch = useDispatch();

  return {
    elegidas: useSelector(seleccionarElegidas),
    apostadas: useSelector(seleccionarApostadas),
    onElegir: (seleccionId: string) => {
      dispatch(elegirSeleccionDeMercado({ mercadoId, seleccionId }));
    },
    onQuitar: (seleccionId: string) => {
      dispatch(quitarSeleccion(seleccionId));
    },
  };
}

// <TarjetaMercadoConectado mercadoId="123" 
//    onElegir={(seleccionId: string) => {
//      dispatch(elegirSeleccionDeMercado({ mercadoId, seleccionId }));
//    }} 
//    onQuitar={(seleccionId: string) => {
//      dispatch(quitarSeleccion(seleccionId));
//    }}
// />
// <TarjetaMercadoConBoleto mercadoId="123"  />