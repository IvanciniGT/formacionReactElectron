// El panel, enganchado al slice «boleto»: las líneas salen del store, y lo que hace el
// jugador con el boleto vuelve a él como acciones.
import {
  quitarSeleccion,
  seleccionarLineas,
  validarBoleto,
  vaciarBoleto,
} from "@apuestas-deportivas/boleto-estado";
import { useDispatch, useSelector } from "react-redux";
import type { Apuesta } from "../Boleto/Boleto.MaquinaEstados";

export interface AvisosPanelBoletoConectado {
  // Además de apuntarlo en el store, se avisa a quien lo usa: es quien sabe mandar la
  // apuesta al servidor, o dejar marchar al jugador.
  readonly onValidar?: ((apuesta: Apuesta) => void) | undefined;
  readonly onDescartar?: (() => void) | undefined;
}

export function usePanelBoletoConectado({
  onValidar,
  onDescartar,
}: AvisosPanelBoletoConectado) {
  const dispatch = useDispatch();
  const lineas = useSelector(seleccionarLineas);

  return {
    lineas,
    onQuitar: (seleccionId: string) => {
      dispatch(quitarSeleccion(seleccionId));
    },
    // Antes el aviso, con la apuesta entera: al apuntarlo, el store vacía el boleto.
    onValidar: (apuesta: Apuesta) => {
      onValidar?.(apuesta);
      dispatch(validarBoleto());
    },
    onDescartar: () => {
      dispatch(vaciarBoleto());
      onDescartar?.();
    },
  };
}
