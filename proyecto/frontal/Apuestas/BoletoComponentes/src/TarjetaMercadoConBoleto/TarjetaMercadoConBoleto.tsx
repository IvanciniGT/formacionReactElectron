// La tarjeta de un mercado del catálogo, enganchada al boleto: la TarjetaMercadoConectada
// de catalogo-componentes, con lo elegido y lo apostado sacados del slice «boleto», y con
// sus pulsaciones apuntadas en él. Necesita un <Provider> con los dos slices inyectados.
//
// El contrato:
//   nombre   <TarjetaMercadoConBoleto>
//   entradas mercadoId
//   salidas  ninguna: elegir y quitar van al store
import { TarjetaMercadoConectada } from "@apuestas-deportivas/catalogo-componentes";
import { useTarjetaMercadoConBoleto } from "./useTarjetaMercadoConBoleto";

export interface PropsTarjetaMercadoConBoleto {
  readonly mercadoId: string;
}

export function TarjetaMercadoConBoleto({
  mercadoId,
}: PropsTarjetaMercadoConBoleto) {
  const boleto = useTarjetaMercadoConBoleto(mercadoId);

  return (
    <TarjetaMercadoConectada
      mercadoId={mercadoId}
      elegidas={boleto.elegidas}
      apostadas={boleto.apostadas}
      onElegir={boleto.onElegir}
      onQuitar={boleto.onQuitar}
    />
  );
}
