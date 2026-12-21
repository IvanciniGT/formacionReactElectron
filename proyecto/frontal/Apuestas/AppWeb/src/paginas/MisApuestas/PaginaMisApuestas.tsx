// Los boletos del jugador, tal como quedaron al validarlos.
import { BoletoSellado } from "@apuestas-deportivas/boleto-componentes";
import estilos from "./PaginaMisApuestas.module.css";
import { usePaginaMisApuestas } from "./usePaginaMisApuestas";

export function PaginaMisApuestas() {
  const pagina = usePaginaMisApuestas();

  return (
    <>
      <h1 className={estilos.titulo}>Mis apuestas</h1>
      {pagina.vacio && (
        <p className={estilos.nota}>Todavía no has hecho ninguna apuesta.</p>
      )}
      <ul className={estilos.lista}>
        {pagina.apuestas.map((item) => (
          <li key={item.id}>
            <p className={estilos.cuando}>{item.cuando}</p>
            <BoletoSellado apuesta={item.apuesta} />
          </li>
        ))}
      </ul>
    </>
  );
}
