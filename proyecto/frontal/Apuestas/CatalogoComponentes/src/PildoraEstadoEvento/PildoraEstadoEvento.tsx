// La píldora con el estado de un evento (dia9.md): «En juego», «Empieza en 34 minutos»,
// «Mañana a las 18:00», «Aplazado»… Solo pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <PildoraEstadoEvento>
//   entradas estado, comienzo, nuevoComienzo (aplazados), desfaseMs (reloj del servidor);
//            o estado="noEncontrado" cuando quien la usa no tiene el evento
//   salidas  ninguna todavía: solo informa
//
// Es la versión con los datos sueltos. La que los busca por id en el store es
// PildoraEstadoEventoConectada.
import type { EntradaPildora } from "./PildoraEstadoEvento.MaquinaEstados";
import estilos from "./PildoraEstadoEvento.module.css";
import { usePildoraEstadoEvento } from "./usePildoraEstadoEvento";

// Las props son lo que la máquina recibe de fuera, tal cual: o los datos del evento, o que
// no está. Como en el contador, donde las props son los parámetros de iniciarConteo.
export type PropsPildoraEstadoEvento = EntradaPildora;

export function PildoraEstadoEvento(props: PropsPildoraEstadoEvento) {
  const pildora = usePildoraEstadoEvento(props);

  return (
    <span
      // data-estado es lo único que el CSS necesita: el aspecto depende del estado.
      className={estilos.pildora}
      data-estado={pildora.estado}
    >
      {pildora.fecha === null ? (
        pildora.texto
      ) : (
        <time dateTime={pildora.fecha}>{pildora.texto}</time> 
      )}
    </span>
  );
}
// <time>: Ventajas respecto a accesibilidad 