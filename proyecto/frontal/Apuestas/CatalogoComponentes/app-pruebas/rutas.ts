// Las páginas del menú, en un sitio: las usan el menú y la página de inicio.
export const RUTAS = [
  { ruta: "/", titulo: "Inicio" },
  { ruta: "/listado-eventos-item", titulo: "ListadoEventosItem" },
  { ruta: "/listado-eventos", titulo: "ListadoEventos" },
  { ruta: "/listado-eventos-conectado", titulo: "ListadoEventosConectado" },
  { ruta: "/pildora-estado-evento", titulo: "PildoraEstadoEvento" },
  {
    ruta: "/pildora-estado-evento-conectada",
    titulo: "PildoraEstadoEventoConectada",
  },
  { ruta: "/boton-seleccion", titulo: "BotonSeleccion" },
  { ruta: "/tarjeta-mercado", titulo: "TarjetaMercado" },
  { ruta: "/tarjeta-mercado-conectada", titulo: "TarjetaMercadoConectada" },
] as const;
