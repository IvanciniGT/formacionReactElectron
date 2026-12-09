// El esqueleto: un menú con un enlace por componente, y su página al lado.
import { NavLink, Route, Routes } from "react-router";
import estilos from "./App.module.css";
import { PaginaBotonSeleccion } from "./paginas/BotonSeleccion/PaginaBotonSeleccion";
import { PaginaInicio } from "./paginas/Inicio/PaginaInicio";
import { PaginaListadoEventos } from "./paginas/ListadoEventos/PaginaListadoEventos";
import { PaginaListadoEventosConectado } from "./paginas/ListadoEventosConectado/PaginaListadoEventosConectado";
import { PaginaListadoEventosItem } from "./paginas/ListadoEventosItem/PaginaListadoEventosItem";
import { PaginaPildoraEstadoEvento } from "./paginas/PildoraEstadoEvento/PaginaPildoraEstadoEvento";
import { PaginaPildoraEstadoEventoConectada } from "./paginas/PildoraEstadoEventoConectada/PaginaPildoraEstadoEventoConectada";
import { PaginaTarjetaMercado } from "./paginas/TarjetaMercado/PaginaTarjetaMercado";
import { PaginaTarjetaMercadoConectada } from "./paginas/TarjetaMercadoConectada/PaginaTarjetaMercadoConectada";
import { RUTAS } from "./rutas";

export function App() {
  return (
    <div className={estilos.app}>
      <nav className={estilos.menu}>
        <h1 className={estilos.titulo}>Componentes</h1>
        {RUTAS.map((r) => (
          <NavLink
            key={r.ruta}
            to={r.ruta}
            end
            className={({ isActive }) =>
              isActive ? `${estilos.enlace} ${estilos.activo}` : estilos.enlace
            }
          >
            {r.titulo}
          </NavLink>
        ))}
      </nav>
      <main className={estilos.pagina}>
        <Routes>
          <Route index element={<PaginaInicio />} />
          <Route
            path="listado-eventos-item"
            element={<PaginaListadoEventosItem />}
          />
          <Route path="listado-eventos" element={<PaginaListadoEventos />} />
          <Route
            path="listado-eventos-conectado"
            element={<PaginaListadoEventosConectado />}
          />
          <Route
            path="pildora-estado-evento"
            element={<PaginaPildoraEstadoEvento />}
          />
          <Route
            path="pildora-estado-evento-conectada"
            element={<PaginaPildoraEstadoEventoConectada />}
          />
          <Route path="boton-seleccion" element={<PaginaBotonSeleccion />} />
          <Route path="tarjeta-mercado" element={<PaginaTarjetaMercado />} />
          <Route
            path="tarjeta-mercado-conectada"
            element={<PaginaTarjetaMercadoConectada />}
          />
        </Routes>
      </main>
    </div>
  );
}
