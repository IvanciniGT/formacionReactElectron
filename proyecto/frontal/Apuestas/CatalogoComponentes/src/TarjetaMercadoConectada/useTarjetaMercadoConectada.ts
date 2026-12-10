// La tarjeta, enganchada al slice «catalogo»: busca el mercado por su id donde esté (en el
// evento abierto, que es el que llega al día en tiempo real, o como mercado principal de un
// evento del listado).
//
// No pide nada ni se suscribe a nada: eso lo hace quien tiene el listado o el evento abierto.
// El boleto y las apuestas no están en el store todavía: llegan por props.
import {
  seleccionarMercadoPorId,
  seleccionarMercadosPorSaber,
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
  // Como en la píldora: mientras se carga, o sin nada pedido, que no esté no dice nada.
  const porSaber = useSelector(seleccionarMercadosPorSaber);

  if (mercado) return mercado;
  return porSaber ? null : { estado: "noEncontrado" };
}
