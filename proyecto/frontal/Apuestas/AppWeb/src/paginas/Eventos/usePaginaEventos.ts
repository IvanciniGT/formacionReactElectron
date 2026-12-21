// La página del listado: pide los eventos al entrar y los mantiene al día, y de cada uno
// dice lo que la página enseña.
import {
  seleccionarCargaCatalogo,
  seleccionarErrorCatalogo,
  seleccionarEventos,
  solicitarListadoEventos,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { configuracion } from "../../configuracion";
import { rutaDeEvento } from "../../rutas";

export function usePaginaEventos() {
  const dispatch = useDispatch();
  const eventos = useSelector(seleccionarEventos);
  const carga = useSelector(seleccionarCargaCatalogo);
  const error = useSelector(seleccionarErrorCatalogo);

  useEffect(() => {
    dispatch(solicitarListadoEventos());
    const refresco = setInterval(() => {
      dispatch(solicitarListadoEventos());
    }, configuracion.refrescoListadoMs);
    return () => {
      clearInterval(refresco);
    };
  }, [dispatch]);

  return {
    eventos: eventos.map((evento) => ({
      id: evento.id,
      nombre: evento.nombre,
      tipo: evento.tipo.nombre,
      ruta: rutaDeEvento(evento.id),
      mercadoId: evento.mercadoPrincipal?.id ?? null,
    })),
    // Solo la primera vez: en los refrescos ya hay eventos que enseñar, y un «cargando»
    // cada pocos segundos sería un parpadeo.
    cargando: carga === "cargando" && eventos.length === 0,
    vacio: carga === "listo" && eventos.length === 0,
    error:
      carga === "error"
        ? (error ?? "No se han podido traer los eventos.")
        : null,
  };
}
