// La tarjeta de un mercado (dia9.md, «Mercado?»): su nombre, sus selecciones y qué ha
// pasado con él («Suspendido», «Ganó: Sí»…). Solo pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <TarjetaMercado>
//   entradas el mercado (descripcion, estado, selecciones), o estado="noEncontrado";
//            apostadas: los ids de las apuestas del jugador; elegidas, si quien lleva el
//            boleto quiere cambiarlo desde fuera (si no, la tarjeta lo lleva sola)
//   salidas  onElegir(seleccionId), onQuitar(seleccionId): la tarjeta ha elegido o quitado
//            una selección. Si la regla de «nunca todas» no deja, ni lo hace ni avisa
//
// Es la versión con los datos sueltos. La que busca el mercado por id en el store es
// TarjetaMercadoConectada.
import { BotonSeleccion } from "../BotonSeleccion/BotonSeleccion";
import type { EntradaMercado } from "./TarjetaMercado.MaquinaEstados";
import estilos from "./TarjetaMercado.module.css";
import {
  useTarjetaMercado,
  type JugadorTarjetaMercado,
} from "./useTarjetaMercado";

// Las props son lo que la máquina recibe de fuera (un Mercado entero vale) y lo del jugador.
export type PropsTarjetaMercado = EntradaMercado & JugadorTarjetaMercado;

export function TarjetaMercado({
  elegidas,
  apostadas,
  onElegir,
  onQuitar,
  ...entrada
}: PropsTarjetaMercado) {
  const tarjeta = useTarjetaMercado(entrada, {
    elegidas,
    apostadas,
    onElegir,
    onQuitar,
  });

  return (
    <section className={estilos.tarjeta} data-estado={tarjeta.estado}>
      <header className={estilos.cabecera}>
        <h3 className={estilos.descripcion}>{tarjeta.descripcion}</h3>
        {tarjeta.texto !== "" && (
          <span className={estilos.aviso}>{tarjeta.texto}</span>
        )}
      </header>
      {tarjeta.botones.length > 0 && (
        <div
          className={estilos.selecciones}
          role="group"
          aria-label={tarjeta.descripcion}
        >
          {tarjeta.botones.map(({ id, ...boton }) => (
            <BotonSeleccion key={id} {...boton} />
          ))}
        </div>
      )}
    </section>
  );
}
