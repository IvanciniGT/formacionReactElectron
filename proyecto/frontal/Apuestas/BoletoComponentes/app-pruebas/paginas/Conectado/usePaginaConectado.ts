// La lógica de la página: hace de aplicación. Sabe qué mercados enseña, guarda lo último
// validado y hace de navegación: «irse» es intentar cambiar de deporte.
import { seleccionarElegidas } from "@apuestas-deportivas/boleto-estado";
import { useState } from "react";
import { useSelector } from "react-redux";
import { EVENTOS } from "../../../dobles/catalogo-de-ejemplo";
import type { Apuesta } from "../../../src";

const DEPORTES = ["Fútbol", "Baloncesto", "Tenis"];

export function usePaginaConectado() {
  const [deporte, setDeporte] = useState("Fútbol");
  // El deporte al que el jugador quiere irse, mientras el boleto le avisa.
  const [destino, setDestino] = useState<string | null>(null);
  const [ultima, setUltima] = useState<Apuesta | null>(null);
  const pendientes = useSelector(seleccionarElegidas).length;

  return {
    deportes: DEPORTES.map((nombre) => ({
      nombre,
      actual: nombre === deporte,
      // Con el boleto a medias no se va: primero avisa el panel.
      ir: () => {
        if (nombre === deporte) return;
        if (pendientes > 0) setDestino(nombre);
        else setDeporte(nombre);
      },
    })),
    deporte,
    mercados:
      deporte === "Fútbol"
        ? EVENTOS.flatMap((e) =>
            e.mercadoPrincipal
              ? [{ id: e.mercadoPrincipal.id, evento: e.nombre }]
              : [],
          )
        : [],
    saliendo: destino !== null,
    onQuedarse: () => {
      setDestino(null);
    },
    onDescartar: () => {
      if (destino !== null) setDeporte(destino);
      setDestino(null);
    },
    onValidar: setUltima,
    ultima,
  };
}
