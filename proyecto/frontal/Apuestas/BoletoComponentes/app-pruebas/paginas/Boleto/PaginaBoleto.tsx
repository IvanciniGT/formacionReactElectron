// La página del boleto: a la izquierda, unas selecciones de ejemplo que hacen de tarjetas
// de mercado; a la derecha, el boleto, que recibe las elegidas.
import { BandejaBoletos, Boleto } from "../../../src";
import estilos from "./PaginaBoleto.module.css";
import { usePaginaBoleto } from "./usePaginaBoleto";

export function PaginaBoleto() {
  const pagina = usePaginaBoleto();

  return (
    <main className={estilos.pagina}>
      <section className={estilos.mandos}>
        <h1>Boleto</h1>
        <p>
          Las selecciones se eligen fuera del boleto. Aquí hacen de tarjetas de
          mercado estos botones; «Real Madrid» y «Empate» son del mismo mercado,
          y juntas pasan a apuestas sueltas.
        </p>
        <div className={estilos.selecciones}>
          {pagina.selecciones.map((s) => (
            <button
              key={s.seleccionId}
              type="button"
              aria-pressed={s.elegida}
              onClick={s.alternar}
            >
              {s.descripcion} · {s.cuota}
            </button>
          ))}
        </div>
        <p>Lo último validado (lo que llega por onValidar):</p>
        <pre className={estilos.datos}>
          {pagina.ultima === null
            ? "—"
            : JSON.stringify(pagina.ultima, null, 2)}
        </pre>
      </section>
      <div className={estilos.boleto}>
        <Boleto
          lineas={pagina.lineas}
          importe={pagina.importe}
          onQuitar={pagina.onQuitar}
          onSubirImporte={pagina.onSubirImporte}
          onBajarImporte={pagina.onBajarImporte}
          onValidar={pagina.onValidar}
          onCortar={pagina.onCortar}
        />
        <BandejaBoletos apuestas={pagina.enBandeja} />
      </div>
    </main>
  );
}
