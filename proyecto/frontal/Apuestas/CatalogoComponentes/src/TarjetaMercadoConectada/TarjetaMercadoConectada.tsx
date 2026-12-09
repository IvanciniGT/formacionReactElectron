// La tarjeta de un mercado del store, por su id: la misma TarjetaMercado, con el mercado
// sacado del slice «catalogo». Necesita un <Provider> de react-redux con ese slice
// inyectado.
//
// El contrato:
//   nombre   <TarjetaMercadoConectada>
//   entradas mercadoId; elegidas y apostadas (el boleto y las apuestas no están en el store)
//   salidas  onElegir(seleccionId), onQuitar(seleccionId)
//
// Mientras no se sabe si el mercado existe (cargando, o sin pedir), no pinta nada; si se
// sabe que no está, «Mercado no disponible».
import { TarjetaMercado } from "../TarjetaMercado/TarjetaMercado";
import type { JugadorTarjetaMercado } from "../TarjetaMercado/useTarjetaMercado";
import { useTarjetaMercadoConectada } from "./useTarjetaMercadoConectada";

export type PropsTarjetaMercadoConectada = JugadorTarjetaMercado & {
  readonly mercadoId: string;
};

export function TarjetaMercadoConectada({
  mercadoId,
  ...jugador
}: PropsTarjetaMercadoConectada) {
  const entrada = useTarjetaMercadoConectada(mercadoId);
  return entrada === null ? null : <TarjetaMercado {...entrada} {...jugador} />;
}
