// El panel del boleto con las selecciones del store: el mismo PanelBoleto, con las líneas
// sacadas del slice «boleto». Necesita un <Provider> de react-redux con ese slice
// inyectado.
//
// El contrato:
//   nombre   <PanelBoletoConectado>
//   entradas saliendo: el jugador intenta irse de la página
//   salidas  onValidar(apuesta), onQuedarse, onDescartar. Quitar una línea, validar y
//            tirar el boleto ya los apunta él en el store
import { PanelBoleto } from "../PanelBoleto/PanelBoleto";
import {
  usePanelBoletoConectado,
  type AvisosPanelBoletoConectado,
} from "./usePanelBoletoConectado";

export interface PropsPanelBoletoConectado extends AvisosPanelBoletoConectado {
  readonly saliendo?: boolean | undefined;
  readonly onQuedarse?: (() => void) | undefined;
}

export function PanelBoletoConectado({
  saliendo,
  onQuedarse,
  onValidar,
  onDescartar,
}: PropsPanelBoletoConectado) {
  const panel = usePanelBoletoConectado({ onValidar, onDescartar });

  return (
    <PanelBoleto
      lineas={panel.lineas}
      onQuitar={panel.onQuitar}
      onValidar={panel.onValidar}
      saliendo={saliendo}
      onQuedarse={onQuedarse}
      onDescartar={panel.onDescartar}
    />
  );
}
