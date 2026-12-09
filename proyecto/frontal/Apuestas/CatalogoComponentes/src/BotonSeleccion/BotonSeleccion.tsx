// El botón de una selección (dia9.md, «COMPONENTE SELECCION»): su descripción, su cuota y
// hacia dónde se movió, y si se puede elegir, si está en el boleto o cómo acabó. Solo
// pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <BotonSeleccion>
//   entradas descripcion, cuota, tendencia, resultado (del catálogo); estadoMercado;
//            elegida, apostable, apostada (del jugador)
//   salidas  onElegir, onQuitar: se ha pulsado. El botón no se marca solo: lo marca quien
//            lleva el boleto, devolviéndole elegida
//
// Normalmente no se usa suelto, sino dentro de TarjetaMercado, que sabe cuáles se pueden
// elegir.
import type { DatosSeleccion } from "./BotonSeleccion.MaquinaEstados";
import estilos from "./BotonSeleccion.module.css";
import {
  useBotonSeleccion,
  type AvisosBotonSeleccion,
} from "./useBotonSeleccion";

// Las props son lo que la máquina recibe de fuera, tal cual, y los avisos.
export type PropsBotonSeleccion = DatosSeleccion & AvisosBotonSeleccion;

export function BotonSeleccion({
  onElegir,
  onQuitar,
  ...datos
}: PropsBotonSeleccion) {
  const boton = useBotonSeleccion(datos, { onElegir, onQuitar });

  return (
    <button
      type="button"
      className={estilos.seleccion}
      // El aspecto lo elige el CSS por el estado, la tendencia y si está apostada.
      data-estado={boton.estado}
      data-tendencia={boton.tendencia}
      data-apostada={boton.apostada}
      aria-pressed={boton.marcada}
      disabled={!boton.pulsable}
      title={boton.ayuda}
      onClick={boton.alPulsar}
    >
      <span className={estilos.descripcion}>{boton.descripcion}</span>
      <span
        // Con otra key, React crea el elemento de nuevo, y la animación del cambio vuelve a
        // empezar: un destello por cada cuota nueva.
        key={boton.cuota}
        className={estilos.cuota}
        data-cambiada={boton.cambiada}
      >
        {boton.cuota}
      </span>
      {boton.etiqueta !== "" && (
        <span className={estilos.etiqueta}>{boton.etiqueta}</span>
      )}
      {boton.apostada && <span className={estilos.apostada}>Tu apuesta</span>}
    </button>
  );
}
