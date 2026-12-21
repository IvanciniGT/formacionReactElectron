// Lo que rodea a todas las páginas: la cabecera con el jugador y su saldo, el aviso si
// hay algo que contarle, la página que toque y, a la derecha, el panel del boleto.
import { PanelBoletoConectado } from "@apuestas-deportivas/boleto-componentes";
import { NavLink, Outlet } from "react-router";
import { RUTA_APUESTAS } from "../rutas";
import estilos from "./Marco.module.css";
import { useMarco } from "./useMarco";

export function Marco() {
  const marco = useMarco();

  return (
    <>
      <header className={estilos.cabecera}>
        <span className={estilos.marca}>Apuestas deportivas</span>
        <nav className={estilos.navegacion} aria-label="Secciones">
          <NavLink to="/" end>
            Eventos
          </NavLink>
          <NavLink to={RUTA_APUESTAS}>{marco.textoApuestas}</NavLink>
        </nav>
        <p className={estilos.jugador}>
          <span>{marco.nombre}</span>
          <strong aria-label="Saldo">{marco.textoSaldo}</strong>
        </p>
      </header>

      {marco.aviso !== null && (
        <div className={estilos.aviso} role="alert">
          <p>{marco.aviso}</p>
          <button type="button" onClick={marco.onDescartarAviso}>
            Entendido
          </button>
        </div>
      )}

      <main className={estilos.pagina}>
        <Outlet />
      </main>

      <PanelBoletoConectado
        saliendo={marco.saliendo}
        onQuedarse={marco.onQuedarse}
        onDescartar={marco.onDescartar}
      />
    </>
  );
}
