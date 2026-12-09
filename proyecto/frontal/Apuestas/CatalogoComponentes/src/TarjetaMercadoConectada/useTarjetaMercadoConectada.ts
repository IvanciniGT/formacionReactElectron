// La tarjeta, enganchada al slice «catalogo»: busca el mercado por su id donde esté (en el
// evento abierto, que es el que llega al día en tiempo real, o como mercado principal de un
// evento del listado).
//
// No pide nada ni se suscribe a nada: eso lo hace quien tiene el listado o el evento abierto.
// El boleto y las apuestas no están en el store todavía: llegan por props.
import {
  seleccionarCargaCatalogo,
  seleccionarCargaEvento,
  seleccionarCargandoEventos,
  seleccionarCatalogo,
  seleccionarMercadoPorId,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { useSelector } from "react-redux";
import type { EntradaMercado } from "../TarjetaMercado/TarjetaMercado.MaquinaEstados";

// null: todavía no se sabe si el mercado existe, y no hay nada que pintar.
export function useTarjetaMercadoConectada(
  mercadoId: string,
): EntradaMercado | null {
  const mercado = useSelector((estado: EstadoConCatalogo) =>
    seleccionarMercadoPorId(estado, mercadoId),
  );
  const cargando = useSelector(seleccionarCargandoEventos);
  const cargandoMercados = useSelector(
    (estado: EstadoConCatalogo) =>
      seleccionarCatalogo(estado).evento.cargaMercados === "cargando",
  );
  // Como en la píldora: sin nada pedido, que no esté no dice nada todavía.
  const cargaListado = useSelector(seleccionarCargaCatalogo);
  const cargaEvento = useSelector(seleccionarCargaEvento);
  const nadaPedido = cargaListado === "inactivo" && cargaEvento === "inactivo";

  if (mercado) return mercado;
  return cargando || cargandoMercados || nadaPedido
    ? null
    : { estado: "noEncontrado" };
}
