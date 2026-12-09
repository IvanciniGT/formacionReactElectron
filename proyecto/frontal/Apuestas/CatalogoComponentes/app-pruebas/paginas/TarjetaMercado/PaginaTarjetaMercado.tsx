// La tarjeta sola: todos sus estados a la vez, y un laboratorio con un mercado de verdad,
// en el que la página hace de catálogo y de boleto.
import type { EstadoMercado } from "@apuestas-deportivas/catalogo-servicios-api";
import { TarjetaMercado } from "../../../src/TarjetaMercado/TarjetaMercado";
import lab from "../comun/Laboratorio.module.css";
import estilos from "../comun/Pagina.module.css";
import { usePaginaTarjetaMercado } from "./usePaginaTarjetaMercado";

const ESTADOS: readonly EstadoMercado[] = [
  "abierto",
  "suspendido",
  "cerrado",
  "anulado",
];

export function PaginaTarjetaMercado() {
  const pagina = usePaginaTarjetaMercado();

  return (
    <>
      <h2 className={estilos.titulo}>TarjetaMercado</h2>
      <p className={estilos.explicacion}>
        Un mercado con sus selecciones y lo que ha pasado con él. Sabe qué
        selecciones se pueden elegir: cualquiera, menos la última que falta,
        porque elegirlas todas no es apostar.
      </p>

      <h3 className={estilos.caso}>Todos los casos</h3>
      <table className={lab.casos}>
        <tbody>
          {pagina.casos.map((c) => (
            <tr key={c.caso}>
              <th scope="row">{c.caso}</th>
              <td>
                <TarjetaMercado {...c.props} />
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
          <TarjetaMercado
            key={pagina.montaje}
            {...pagina.mercado}
            elegidas={pagina.elegidas}
            apostadas={pagina.apostadas}
            onElegir={pagina.onElegir}
            onQuitar={pagina.onQuitar}
          />
        </div>

        <fieldset className={lab.grupo}>
          <legend>Catálogo</legend>
          {ESTADOS.map((estado) => (
            <button
              key={estado}
              type="button"
              aria-pressed={pagina.mercado.estado === estado}
              onClick={() => {
                pagina.cambiarEstado(estado);
              }}
            >
              {estado}
            </button>
          ))}
          <button type="button" onClick={pagina.moverUnaCuota}>
            Mover una cuota
          </button>
        </fieldset>

        <fieldset className={lab.grupo}>
          <legend>Resolver: cierra y gana…</legend>
          {pagina.mercado.selecciones.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                pagina.resolver(s.id);
              }}
            >
              {s.descripcion}
            </button>
          ))}
        </fieldset>

        <fieldset className={lab.grupo}>
          <legend>Boleto</legend>
          <button
            type="button"
            disabled={pagina.elegidas.length === 0}
            onClick={pagina.apostar}
          >
            Apostar lo elegido
          </button>
          <button type="button" onClick={pagina.reiniciar}>
            Empezar de nuevo
          </button>
        </fieldset>

        <dl className={lab.datos}>
          <dt>elegidas</dt>
          <dd>{pagina.elegidas.join(", ") || "—"}</dd>
          <dt>apostadas</dt>
          <dd>{pagina.apostadas.join(", ") || "—"}</dd>
        </dl>
      </div>
    </>
  );
}
