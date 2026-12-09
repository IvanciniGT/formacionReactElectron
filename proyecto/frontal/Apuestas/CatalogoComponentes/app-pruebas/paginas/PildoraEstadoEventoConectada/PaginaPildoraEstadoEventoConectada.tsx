// La píldora conectada, contra el store de prueba de main.tsx: una por id, y los mandos que
// hacen de aplicación.
import { PildoraEstadoEventoConectada } from "../../../src/PildoraEstadoEventoConectada/PildoraEstadoEventoConectada";
import estilos from "../comun/Pagina.module.css";
import {
  IDS,
  usePaginaPildoraEstadoEventoConectada,
} from "./usePaginaPildoraEstadoEventoConectada";

export function PaginaPildoraEstadoEventoConectada() {
  const pagina = usePaginaPildoraEstadoEventoConectada();

  return (
    <>
      <h2 className={estilos.titulo}>PildoraEstadoEventoConectada</h2>
      <p className={estilos.explicacion}>
        Busca el evento por id en el slice «catalogo»: el abierto si es ese, si
        no el del listado. La página pide el listado al entrar, como haría una
        aplicación; mientras llega (800 ms), las píldoras no pintan nada, porque
        aún no se sabe si el evento existe. El servidor en memoria dice que son
        las 18:00 del 11/5/2030, y las píldoras cuentan desde ahí. Para simular
        cambios en tiempo real, abre antes un evento.
      </p>
      <div className={estilos.mandos}>
        <button type="button" onClick={pagina.pedirListado}>
          solicitarListadoEventos
        </button>
        {IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              pagina.abrir(id);
            }}
          >
            solicitarEvento({id})
          </button>
        ))}
      </div>
      <div className={estilos.mandos}>
        <span className={estilos.caso}>
          Tiempo real, al evento abierto ({pagina.abiertoId ?? "ninguno"}):
        </span>
        {pagina.cambios.map(({ texto, accion }) => (
          <button
            key={texto}
            type="button"
            disabled={!pagina.hayAbierto}
            onClick={accion}
          >
            {texto}
          </button>
        ))}
      </div>
      {IDS.map((id) => (
        <div key={id}>
          <p className={estilos.caso}>eventoId=&quot;{id}&quot;</p>
          <PildoraEstadoEventoConectada eventoId={id} />
        </div>
      ))}
      <p className={estilos.ultimo}>
        En el store: listado {pagina.cargaListado}, evento abierto{" "}
        {pagina.abiertoId ?? "(ninguno)"} ({pagina.cargaEvento})
      </p>
    </>
  );
}
