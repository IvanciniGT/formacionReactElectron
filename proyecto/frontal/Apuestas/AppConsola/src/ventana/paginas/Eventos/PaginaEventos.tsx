// El listado de eventos, como en la web: cada uno con su estado y su mercado principal,
// que ya se puede apostar desde aquí. Los componentes son los mismos; la página es de la
// consola porque cada aplicación decide cómo se reparte su pantalla.
import { TarjetaMercadoConBoleto } from "@apuestas-deportivas/boleto-componentes";
import { PildoraEstadoEventoConectada } from "@apuestas-deportivas/catalogo-componentes";
import { Link } from "react-router";
import estilos from "./PaginaEventos.module.css";
import { usePaginaEventos } from "./usePaginaEventos";

export function PaginaEventos() {
  const pagina = usePaginaEventos();

  return (
    <>
      <h1 className={estilos.titulo}>Eventos</h1>
      {pagina.cargando && <p className={estilos.nota}>Cargando eventos…</p>}
      {pagina.vacio && <p className={estilos.nota}>No hay eventos ahora.</p>}
      {pagina.error !== null && (
        <p className={estilos.error} role="alert">
          {pagina.error}
        </p>
      )}
      {pagina.eventos.map((evento) => (
        <article
          key={evento.id}
          className={estilos.evento}
          aria-label={evento.nombre}
        >
          <header className={estilos.cabecera}>
            <span className={estilos.tipo}>{evento.tipo}</span>
            <h2>
              <Link to={evento.ruta}>{evento.nombre}</Link>
            </h2>
            <PildoraEstadoEventoConectada eventoId={evento.id} />
          </header>
          {evento.mercadoId === null ? (
            <p className={estilos.nota}>Sin cuotas todavía.</p>
          ) : (
            <TarjetaMercadoConBoleto mercadoId={evento.mercadoId} />
          )}
          <Link className={estilos.mas} to={evento.ruta}>
            Ver todos los mercados
          </Link>
        </article>
      ))}
    </>
  );
}
