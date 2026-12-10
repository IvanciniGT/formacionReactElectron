// Los componentes del boleto. Sus estilos van aparte: la aplicación importa una vez
// "@apuestas-deportivas/boleto-componentes/estilos.css".
export { Boleto, type PropsBoleto } from "./Boleto/Boleto";
export {
  EstadoBoleto,
  type Apuesta,
  type DatosLinea,
  type TipoApuesta,
} from "./Boleto/Boleto.MaquinaEstados";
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
