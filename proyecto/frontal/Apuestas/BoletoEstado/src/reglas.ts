// Las reglas de qué se puede meter en un boleto. Funciones puras: las usan los efectos del
// slice, para no dejar pasar lo que no se puede, y la tarjeta de un mercado, para apagar el
// botón antes de que nadie lo pulse.

// La regla de dia9.md: «¿Puedo apostar a todas las selecciones disponibles? NO». Elegir
// todas las de un mercado es cubrir todos los resultados: no es apostar. Y cuentan igual
// las que están en el boleto que aquellas a las que ya se ha apostado antes (dia9.md:
// apostable «viene condicionado por… el resto de selecciones a las que haya apostado
// previamente»).
//
// Así que se puede elegir cualquiera mientras no sea la última que falta por cubrir; las ya
// cubiertas, siempre (para quitarlas del boleto, o volver a apostar a ellas). Un mercado de
// una sola selección no tiene «todas las demás»: esa se puede elegir.
//
// cubiertas puede traer selecciones de otros mercados (el boleto y las apuestas enteros):
// solo cuentan las de este. Que el mercado esté abierto lo mira quien pregunta.
export function sePuedeElegir(
  seleccionesDelMercado: readonly string[],
  cubiertas: readonly string[],
  seleccionId: string,
): boolean {
  if (!seleccionesDelMercado.includes(seleccionId)) return false;
  if (cubiertas.includes(seleccionId) || seleccionesDelMercado.length < 2) {
    return true;
  }
  const deEste = seleccionesDelMercado.filter((id) =>
    cubiertas.includes(id),
  ).length;
  return deEste < seleccionesDelMercado.length - 1;
}
