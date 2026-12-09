// Hace de aplicación: pide el listado al entrar, lleva el boleto (que no está en el store
// todavía), abre eventos y simula los cambios que llegarían por tiempo real al mercado
// principal del evento abierto, que el servicio en memoria no tiene.
import {
  recibirCambio,
  seleccionarCatalogo,
  solicitarEvento,
  solicitarListadoEventos,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import type {
  CambioDeMercado,
  Id,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

// Los mercados principales del servicio en memoria (e4 no tiene) y uno que no existe.
export const MERCADOS = [
  "e1-1x2",
  "e2-1x2",
  "e3-ganador",
  "no-existe",
] as const;
export const EVENTOS = ["e1", "e2", "e3"] as const;

// Como en la píldora: el cambio lleva la hora del servidor, que se calcula al pulsar.
function horaDelServidor(desfaseMs: number): Date {
  return new Date(Date.now() + desfaseMs);
}

export function usePaginaTarjetaMercadoConectada() {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(solicitarListadoEventos());
  }, [dispatch]);
  const abierto = useSelector(
    (estado: EstadoConCatalogo) => seleccionarCatalogo(estado).evento,
  );
  const [elegidas, setElegidas] = useState<readonly Id[]>([]);
  const principal = abierto.detalle?.mercadoPrincipal ?? null;

  const mandar = (
    cuotas: { seleccionId: Id; cuota: number; tendencia: "sube" | "baja" }[],
    mercados: CambioDeMercado[],
  ) => {
    if (!abierto.detalle || principal === null) return;
    dispatch(
      recibirCambio({
        tipo: "cuotas",
        marca: String(Number(abierto.detalle.marca) + 1),
        instante: horaDelServidor(abierto.desfaseRelojMs),
        cuotas: cuotas.map((c) => ({ ...c, mercadoId: principal.id })),
        mercados,
      }),
    );
  };
  const estado = (
    e: CambioDeMercado["estado"],
    resultados: CambioDeMercado["resultados"] = [],
  ) => {
    if (principal === null) return;
    mandar([], [{ mercadoId: principal.id, estado: e, resultados }]);
  };

  return {
    elegidas,
    onElegir: (id: Id) => {
      setElegidas((e) => [...e, id]);
    },
    onQuitar: (id: Id) => {
      setElegidas((e) => e.filter((x) => x !== id));
    },
    abrir: (id: string) => {
      dispatch(solicitarEvento(id));
    },
    abiertoId: abierto.id,
    principal,
    subirLaPrimera: () => {
      const s = principal?.selecciones[0];
      if (s)
        mandar(
          [
            {
              seleccionId: s.id,
              cuota: Math.round((s.cuota + 0.15) * 100) / 100,
              tendencia: "sube",
            },
          ],
          [],
        );
    },
    suspender: () => {
      estado("suspendido");
    },
    abrirMercado: () => {
      estado("abierto");
    },
    cerrar: () => {
      estado("cerrado");
    },
    // Gana la primera; pierden las demás.
    resolver: () => {
      estado(
        "cerrado",
        (principal?.selecciones ?? []).map((s, i) => ({
          seleccionId: s.id,
          resultado: i === 0 ? "ganadora" : "perdedora",
        })),
      );
    },
    anular: () => {
      estado(
        "anulado",
        (principal?.selecciones ?? []).map((s) => ({
          seleccionId: s.id,
          resultado: "anulada",
        })),
      );
    },
  };
}
