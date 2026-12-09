// La píldora sola: todos los casos de dia9.md a la vez, y un laboratorio para provocar cada
// transición de su máquina de estados.
import { PildoraEstadoEvento } from "../../../src/PildoraEstadoEvento/PildoraEstadoEvento";
import estilos from "../comun/Pagina.module.css";
import propios from "./PaginaPildoraEstadoEvento.module.css";
import {
  COMIENZOS,
  DESFASES,
  ESTADOS_EVENTO,
  usePaginaPildoraEstadoEvento,
} from "./usePaginaPildoraEstadoEvento";

const formatoHora = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short",
  timeStyle: "medium",
});

export function PaginaPildoraEstadoEvento() {
  const pagina = usePaginaPildoraEstadoEvento();
  const { envio } = pagina;

  return (
    <>
      <h2 className={estilos.titulo}>PildoraEstadoEvento</h2>
      <p className={estilos.explicacion}>
        El estado de un evento contado como lo quiere leer el jugador: un estado
        de la píldora por cada texto distinto. Los de un evento programado los
        cambia el reloj, cada uno justo cuando su texto cambia.
      </p>

      <h3 className={estilos.caso}>Todos los casos</h3>
      <table className={propios.casos}>
        <tbody>
          {pagina.casos.map((c) => (
            <tr key={c.evento}>
              <th scope="row">{c.evento}</th>
              <td>
                <PildoraEstadoEvento {...c.props} />
              </td>
              <td className={propios.nota}>{c.caso}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className={estilos.caso}>Laboratorio: tú haces de backend</h3>
      <div className={propios.laboratorio}>
        <div className={propios.resultado}>
          {envio.estado === "noEncontrado" ? (
            <PildoraEstadoEvento key={pagina.montaje} estado="noEncontrado" />
          ) : (
            <PildoraEstadoEvento
              key={pagina.montaje}
              estado={envio.estado}
              comienzo={envio.comienzo}
              nuevoComienzo={envio.nuevoComienzo}
              desfaseMs={envio.desfaseMs}
            />
          )}
        </div>

        <fieldset className={propios.grupo}>
          <legend>Estado del evento</legend>
          {ESTADOS_EVENTO.map((estado) => (
            <button
              key={estado}
              type="button"
              aria-pressed={envio.estado === estado}
              onClick={() => {
                pagina.mandarEstado(estado);
              }}
            >
              {estado}
            </button>
          ))}
        </fieldset>

        <fieldset className={propios.grupo}>
          <legend>Hora de comienzo</legend>
          {COMIENZOS.map((c) => (
            <button
              key={c.nombre}
              type="button"
              onClick={() => {
                pagina.mandarComienzo(c.desdeAhoraMs);
              }}
            >
              {c.nombre}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={envio.nuevoComienzo !== null}
            onClick={pagina.alternarFechaNueva}
          >
            Fecha nueva (para un aplazado)
          </button>
        </fieldset>

        <fieldset className={propios.grupo}>
          <legend>Reloj del servidor</legend>
          {DESFASES.map((d) => (
            <button
              key={d.nombre}
              type="button"
              aria-pressed={envio.desfaseMs === d.ms}
              onClick={() => {
                pagina.cambiarDesfase(d.ms);
              }}
            >
              {d.nombre}
            </button>
          ))}
        </fieldset>

        <button type="button" onClick={pagina.volverAMontar}>
          Volver a montar (otra key)
        </button>

        <dl className={propios.datos}>
          <dt>estado</dt>
          <dd>{envio.estado}</dd>
          <dt>comienzo</dt>
          <dd>{formatoHora.format(envio.comienzo)}</dd>
          <dt>nuevoComienzo</dt>
          <dd>
            {envio.nuevoComienzo === null
              ? "—"
              : formatoHora.format(envio.nuevoComienzo)}
          </dd>
          <dt>desfaseMs</dt>
          <dd>{envio.desfaseMs}</dd>
        </dl>
      </div>
    </>
  );
}
