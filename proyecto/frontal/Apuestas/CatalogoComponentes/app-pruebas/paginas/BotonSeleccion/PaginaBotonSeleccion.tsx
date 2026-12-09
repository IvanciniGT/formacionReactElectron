// El botón solo: todos sus estados a la vez, y un laboratorio para provocar cada transición
// de su máquina de estados.
import { BotonSeleccion } from "../../../src/BotonSeleccion/BotonSeleccion";
import lab from "../comun/Laboratorio.module.css";
import estilos from "../comun/Pagina.module.css";
import {
  ESTADOS_MERCADO,
  RESULTADOS,
  usePaginaBotonSeleccion,
} from "./usePaginaBotonSeleccion";

export function PaginaBotonSeleccion() {
  const pagina = usePaginaBotonSeleccion();
  const { props } = pagina;

  return (
    <>
      <h2 className={estilos.titulo}>BotonSeleccion</h2>
      <p className={estilos.explicacion}>
        Una selección de un mercado: su cuota y hacia dónde se movió, si se
        puede elegir, si está en el boleto y cómo acabó. Un estado por cada
        aspecto distinto; «Tu apuesta» va aparte y se combina con cualquiera.
      </p>

      <h3 className={estilos.caso}>Todos los casos</h3>
      <table className={lab.casos}>
        <tbody>
          {pagina.casos.map((c) => (
            <tr key={c.caso}>
              <th scope="row">{c.caso}</th>
              <td>
                <BotonSeleccion {...c.props} />
              </td>
              <td className={lab.nota}>{c.nota}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className={estilos.caso}>
        Laboratorio: tú haces de catálogo y de boleto
      </h3>
      <div className={lab.laboratorio}>
        <div className={lab.resultado}>
          <BotonSeleccion key={pagina.montaje} {...props} />
        </div>

        <fieldset className={lab.grupo}>
          <legend>Estado del mercado</legend>
          {ESTADOS_MERCADO.map((estado) => (
            <button
              key={estado}
              type="button"
              aria-pressed={props.estadoMercado === estado}
              onClick={() => {
                pagina.cambiarMercado(estado);
              }}
            >
              {estado}
            </button>
          ))}
        </fieldset>

        <fieldset className={lab.grupo}>
          <legend>Resultado de la selección</legend>
          {RESULTADOS.map((resultado) => (
            <button
              key={resultado ?? "null"}
              type="button"
              aria-pressed={props.resultado === resultado}
              onClick={() => {
                pagina.cambiarResultado(resultado);
              }}
            >
              {resultado ?? "sin saber (null)"}
            </button>
          ))}
        </fieldset>

        <fieldset className={lab.grupo}>
          <legend>Cuota</legend>
          <button type="button" onClick={pagina.subir}>
            Sube
          </button>
          <button type="button" onClick={pagina.bajar}>
            Baja
          </button>
        </fieldset>

        <fieldset className={lab.grupo}>
          <legend>El jugador</legend>
          <button
            type="button"
            aria-pressed={props.elegida}
            onClick={pagina.alternarElegida}
          >
            elegida
          </button>
          <button
            type="button"
            aria-pressed={props.apostable}
            onClick={pagina.alternarApostable}
          >
            apostable
          </button>
          <button
            type="button"
            aria-pressed={props.apostada}
            onClick={pagina.alternarApostada}
          >
            apostada
          </button>
        </fieldset>

        <button type="button" onClick={pagina.volverAMontar}>
          Volver a montar (otra key)
        </button>

        <dl className={lab.datos}>
          <dt>props</dt>
          <dd>
            {JSON.stringify({
              cuota: props.cuota,
              tendencia: props.tendencia,
              resultado: props.resultado,
              estadoMercado: props.estadoMercado,
              elegida: props.elegida,
              apostable: props.apostable,
              apostada: props.apostada,
            })}
          </dd>
          <dt>avisos</dt>
          <dd>{pagina.avisos.join(" · ") || "—"}</dd>
        </dl>
      </div>
    </>
  );
}
