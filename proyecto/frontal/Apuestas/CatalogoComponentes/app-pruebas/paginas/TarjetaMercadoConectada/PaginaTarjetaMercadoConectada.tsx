// La tarjeta conectada, contra el store de prueba de main.tsx: una por id de mercado, con un
// boleto común a todas, y los mandos que hacen de aplicación.
import { TarjetaMercadoConectada } from "../../../src/TarjetaMercadoConectada/TarjetaMercadoConectada";
import lab from "../comun/Laboratorio.module.css";
import estilos from "../comun/Pagina.module.css";
import {
  EVENTOS,
  MERCADOS,
  usePaginaTarjetaMercadoConectada,
} from "./usePaginaTarjetaMercadoConectada";

export function PaginaTarjetaMercadoConectada() {
  const pagina = usePaginaTarjetaMercadoConectada();
  const hayMercado = pagina.principal !== null;

  return (
    <>
      <h2 className={estilos.titulo}>TarjetaMercadoConectada</h2>
      <p className={estilos.explicacion}>
        Busca el mercado por id en el slice «catalogo»: en el evento abierto si
        está ahí, si no como mercado principal de un evento del listado. La
        página pide el listado al entrar (800 ms) y lleva el boleto, que todavía
        no está en el store. Para simular cambios en tiempo real, abre antes un
        evento: van a su mercado principal.
      </p>
      <div className={estilos.mandos}>
        {EVENTOS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={pagina.abiertoId === id}
            onClick={() => {
              pagina.abrir(id);
            }}
          >
            solicitarEvento({id})
          </button>
        ))}
      </div>
      <div className={estilos.mandos}>
        <button
          type="button"
          disabled={!hayMercado}
          onClick={pagina.subirLaPrimera}
        >
          Sube la primera
        </button>
        <button type="button" disabled={!hayMercado} onClick={pagina.suspender}>
          suspendido
        </button>
        <button
          type="button"
          disabled={!hayMercado}
          onClick={pagina.abrirMercado}
        >
          abierto
        </button>
        <button type="button" disabled={!hayMercado} onClick={pagina.cerrar}>
          cerrado
        </button>
        <button type="button" disabled={!hayMercado} onClick={pagina.resolver}>
          cerrado, gana la primera
        </button>
        <button type="button" disabled={!hayMercado} onClick={pagina.anular}>
          anulado
        </button>
      </div>
      <p className={lab.boleto}>
        Boleto: {pagina.elegidas.join(", ") || "vacío"}
      </p>
      <div className={lab.rejilla}>
        {MERCADOS.map((id) => (
          <div key={id}>
            <h3 className={estilos.caso}>{id}</h3>
            <TarjetaMercadoConectada
              mercadoId={id}
              elegidas={pagina.elegidas}
              onElegir={pagina.onElegir}
              onQuitar={pagina.onQuitar}
            />
          </div>
        ))}
      </div>
    </>
  );
}
