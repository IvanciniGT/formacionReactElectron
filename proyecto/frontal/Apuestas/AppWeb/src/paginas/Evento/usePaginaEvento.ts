// La página de un evento: lo abre al entrar (y con él, sus cambios en tiempo real), lo
// cierra al salir, y enseña sus mercados grupo a grupo.
import {
  abrirGrupo,
  cerrarEvento,
  seleccionarCargaEvento,
  seleccionarCatalogo,
  seleccionarEnVivo,
  seleccionarEvento,
  seleccionarGrupos,
  seleccionarMercados,
  solicitarEvento,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import type { EstadoConCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";

const seleccionarGrupoAbierto = (estado: EstadoConCatalogo) =>
  seleccionarCatalogo(estado).evento.grupo;

export function usePaginaEvento() {
  const dispatch = useDispatch();
  const { eventoId = "" } = useParams();
  const detalle = useSelector(seleccionarEvento);
  const carga = useSelector(seleccionarCargaEvento);
  const grupos = useSelector(seleccionarGrupos);
  const grupoAbierto = useSelector(seleccionarGrupoAbierto);
  const mercados = useSelector(seleccionarMercados);
  const enVivo = useSelector(seleccionarEnVivo);

  useEffect(() => {
    dispatch(solicitarEvento(eventoId));
    return () => {
      dispatch(cerrarEvento());
    };
  }, [dispatch, eventoId]);

  // Lo que hay en el estado puede ser todavía el evento anterior: hasta que llegue este,
  // no se enseña nada de aquel.
  const cargado = detalle?.id === eventoId;
  const primerGrupo = cargado ? grupos[0]?.clave : undefined;

  // Con el evento ya aquí, se abre su primer grupo: una página de evento sin mercados a la
  // vista no sirve de nada.
  useEffect(() => {
    if (primerGrupo !== undefined && grupoAbierto === undefined) {
      dispatch(abrirGrupo(primerGrupo));
    }
  }, [dispatch, primerGrupo, grupoAbierto]);

  return {
    eventoId,
    cargado,
    nombre: cargado ? detalle.nombre : "",
    tipo: cargado ? detalle.tipo.nombre : "",
    cargando: !cargado && carga !== "error",
    error: carga === "error",
    enVivo,
    grupos: (cargado ? grupos : []).map((grupo) => ({
      clave: grupo.clave,
      texto: `${grupo.nombre} (${String(grupo.numeroMercados)})`,
      abierto: grupo.clave === grupoAbierto,
      abrir: () => {
        dispatch(abrirGrupo(grupo.clave));
      },
    })),
    mercados: cargado ? mercados.map((mercado) => mercado.id) : [],
  };
}
