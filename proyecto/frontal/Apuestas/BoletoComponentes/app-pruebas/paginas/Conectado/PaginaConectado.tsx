// Todo junto, como en la aplicación: los mercados del catálogo a la izquierda y el boleto
// en su panel, a la derecha. Unos y otro se hablan solo a través del store.
import { PanelBoletoConectado, TarjetaMercadoConBoleto } from "../../../src";
import estilos from "./PaginaConectado.module.css";
import { usePaginaConectado } from "./usePaginaConectado";

export function PaginaConectado() {
  const pagina = usePaginaConectado();

  return (
    <>
      <main className={estilos.pagina}>
        <nav className={estilos.deportes} aria-label="Deportes">
          {pagina.deportes.map((d) => (
            <button
              key={d.nombre}
              type="button"
              aria-current={d.actual ? "page" : undefined}
              onClick={d.ir}
            >
              {d.nombre}
            </button>
          ))}
        </nav>
        <h1>{pagina.deporte}, hoy</h1>
        {pagina.mercados.length === 0 && (
          <p className={estilos.nada}>No hay partidos de ejemplo aquí.</p>
        )}
        {pagina.mercados.map((m) => (
          <section key={m.id} className={estilos.mercado}>
            <h2>{m.evento}</h2>
            <TarjetaMercadoConBoleto mercadoId={m.id} />
          </section>
        ))}
        <p>Lo último validado (lo que llega por onValidar):</p>
        <pre>
          {pagina.ultima === null
            ? "—"
            : JSON.stringify(pagina.ultima, null, 2)}
        </pre>
      </main>
      <PanelBoletoConectado
        saliendo={pagina.saliendo}
        onQuedarse={pagina.onQuedarse}
        onDescartar={pagina.onDescartar}
        onValidar={pagina.onValidar}
      />
    </>
  );
}
