// Las apuestas hechas en el puesto, cada una con su boleto y con lo que ha pasado con su
// resguardo. Es la página que la web no tiene: allí no hay papel que entregar.
import { BoletoSellado } from "@apuestas-deportivas/boleto-componentes";
import { ResguardoDeApuesta } from "../../componentes/ResguardoDeApuesta/ResguardoDeApuesta";
import estilos from "./PaginaResguardos.module.css";
import { usePaginaResguardos } from "./usePaginaResguardos";

export function PaginaResguardos() {
  const pagina = usePaginaResguardos();

  return (
    <>
      <h1 className={estilos.titulo}>Resguardos</h1>
      {pagina.vacio && (
        <p className={estilos.nota}>Todavía no se ha hecho ninguna apuesta.</p>
      )}
      <ul className={estilos.lista}>
        {pagina.apuestas.map((item) => (
          <li key={item.id}>
            <p className={estilos.cuando}>{item.cuando}</p>
            <BoletoSellado apuesta={item.apuesta} />
            <ResguardoDeApuesta apuestaId={item.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
