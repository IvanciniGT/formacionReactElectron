// Lo que rodea a todas las páginas: la cabecera con el jugador al que se atiende y su
// saldo, el aviso si hay algo que contar, la página que toque, el panel del boleto a la
// derecha y, abajo, con qué impresora cuenta el puesto.
import { PanelBoletoConectado } from "@apuestas-deportivas/boleto-componentes";
import { NavLink, Outlet } from "react-router";
import { RUTA_RESGUARDOS } from "../rutas";
import estilos from "./Marco.module.css";
import { useMarco } from "./useMarco";

export function Marco() {
  const marco = useMarco();

  return (
    <>
      <header className={estilos.cabecera}>
        <span className={estilos.marca}>Consola de sala</span>
        <nav className={estilos.navegacion} aria-label="Secciones">
          <NavLink to="/" end>
            Eventos
          </NavLink>
          <NavLink to={RUTA_RESGUARDOS}>{marco.textoResguardos}</NavLink>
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

      <footer className={estilos.puesto} aria-label="Puesto">
        {marco.textoDispositivo}
      </footer>
    </>
  );
}
