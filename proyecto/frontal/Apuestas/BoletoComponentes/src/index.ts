// Los componentes del boleto. Sus estilos van aparte: la aplicación importa una vez
// "@apuestas-deportivas/boleto-componentes/estilos.css". Los modelos (una línea, una
// apuesta) no están aquí: son de "@apuestas-deportivas/boleto-estado".
export { Boleto, type PropsBoleto } from "./Boleto/Boleto";
export { EstadoBoleto } from "./Boleto/Boleto.MaquinaEstados";
export { LineaBoleto, type PropsLineaBoleto } from "./LineaBoleto/LineaBoleto";
export { PanelBoleto, type PropsPanelBoleto } from "./PanelBoleto/PanelBoleto";
export { EstadoPanel } from "./PanelBoleto/PanelBoleto.MaquinaEstados";
export {
  PanelBoletoConectado,
  type PropsPanelBoletoConectado,
} from "./PanelBoletoConectado/PanelBoletoConectado";
export {
  TarjetaMercadoConBoleto,
  type PropsTarjetaMercadoConBoleto,
} from "./TarjetaMercadoConBoleto/TarjetaMercadoConBoleto";
export {
  BandejaBoletos,
  type PropsBandejaBoletos,
} from "./BandejaBoletos/BandejaBoletos";
export { EstadoBandeja } from "./BandejaBoletos/BandejaBoletos.MaquinaEstados";
export {
  BoletoSellado,
  type PropsBoletoSellado,
} from "./BoletoSellado/BoletoSellado";
export {
  ResguardoBoleto,
  type PropsResguardoBoleto,
} from "./ResguardoBoleto/ResguardoBoleto";
