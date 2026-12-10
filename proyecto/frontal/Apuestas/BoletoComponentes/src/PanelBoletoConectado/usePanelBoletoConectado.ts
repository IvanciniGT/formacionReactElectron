// El panel, enganchado al slice «boleto»: las líneas salen del store, y lo que hace el
// jugador con el boleto vuelve a él como acciones.
import {
  bajarImporte,
  quitarSeleccion,
  seleccionarGuardados,
  seleccionarImporte,
  seleccionarLineas,
  subirImporte,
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
  const importe = useSelector(seleccionarImporte);
  const guardados = useSelector(seleccionarGuardados);

  return {
    lineas,
    importe,
    guardados,
    onQuitar: (seleccionId: string) => {
      dispatch(quitarSeleccion(seleccionId));
    },
    onSubirImporte: () => {
      dispatch(subirImporte());
    },
    onBajarImporte: () => {
      dispatch(bajarImporte());
    },
    // La apuesta entera va al store: es una apuesta hecha desde ahora, se corte o no el
    // boleto. Que siga colgando es cosa de la pantalla, no del store.
    onValidar: (apuesta: Apuesta) => {
      onValidar?.(apuesta);
      dispatch(validarBoleto(apuesta));
    },
    onDescartar: () => {
      dispatch(vaciarBoleto());
      onDescartar?.();
    },
  };
}
