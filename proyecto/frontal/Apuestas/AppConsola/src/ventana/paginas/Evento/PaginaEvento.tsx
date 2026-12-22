// Un evento con todos sus mercados, por grupos. Las cuotas cambian solas: mientras la
// página está abierta, el catálogo recibe los cambios del servidor en tiempo real.
import { TarjetaMercadoConBoleto } from "@apuestas-deportivas/boleto-componentes";
import { PildoraEstadoEventoConectada } from "@apuestas-deportivas/catalogo-componentes";
import { Link } from "react-router";
import estilos from "./PaginaEvento.module.css";
import { usePaginaEvento } from "./usePaginaEvento";

export function PaginaEvento() {
  const pagina = usePaginaEvento();

  return (
    <>
      <Link className={estilos.volver} to="/">
        ← Todos los eventos
      </Link>
      {pagina.cargando && <p className={estilos.nota}>Cargando el evento…</p>}
      {pagina.error && (
        <p className={estilos.error} role="alert">
          No se ha podido traer este evento.
        </p>
      )}
      {pagina.cargado && (
        <>
          <header className={estilos.cabecera}>
            <span className={estilos.tipo}>{pagina.tipo}</span>
            <h1>{pagina.nombre}</h1>
            <PildoraEstadoEventoConectada eventoId={pagina.eventoId} />
            {pagina.enVivo && (
              <span className={estilos.vivo}>Cuotas en tiempo real</span>
            )}
          </header>
          <nav className={estilos.grupos} aria-label="Grupos de mercados">
            {pagina.grupos.map((grupo) => (
              <button
                key={grupo.clave}
                type="button"
                aria-current={grupo.abierto ? "page" : undefined}
                onClick={grupo.abrir}
              >
                {grupo.texto}
              </button>
            ))}
          </nav>
          {pagina.mercados.map((mercadoId) => (
            <TarjetaMercadoConBoleto key={mercadoId} mercadoId={mercadoId} />
          ))}
        </>
      )}
    </>
  );
}
