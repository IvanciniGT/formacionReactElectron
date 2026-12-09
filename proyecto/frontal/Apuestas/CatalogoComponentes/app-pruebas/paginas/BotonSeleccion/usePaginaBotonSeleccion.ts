// El laboratorio del botón: la página hace de catálogo (el mercado, la cuota, el resultado)
// y de boleto (elegida, apostada). El botón solo avisa; la página decide.
import type {
  EstadoMercado,
  ResultadoSeleccion,
  Tendencia,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { useState } from "react";
import { CASOS_BOTON } from "../../../dobles/BotonSeleccion/casos";

export const ESTADOS_MERCADO: readonly EstadoMercado[] = [
  "abierto",
  "suspendido",
  "cerrado",
  "anulado",
];
export const RESULTADOS: readonly (ResultadoSeleccion | null)[] = [
  null,
  "ganadora",
  "perdedora",
  "anulada",
];

export function usePaginaBotonSeleccion() {
  const [estadoMercado, setEstadoMercado] = useState<EstadoMercado>("abierto");
  const [resultado, setResultado] = useState<ResultadoSeleccion | null>(null);
  const [cuota, setCuota] = useState(2.5);
  const [tendencia, setTendencia] = useState<Tendencia>("igual");
  const [elegida, setElegida] = useState(false);
  const [apostable, setApostable] = useState(true);
  const [apostada, setApostada] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [montaje, setMontaje] = useState(0);

  const avisar = (aviso: string) => {
    setAvisos((anteriores) => [aviso, ...anteriores].slice(0, 5));
  };
  const moverCuota = (diferencia: number) => {
    setCuota((actual) =>
      Math.max(1.01, Math.round((actual + diferencia) * 100) / 100),
    );
    setTendencia(diferencia > 0 ? "sube" : "baja");
  };

  return {
    casos: CASOS_BOTON,
    props: {
      descripcion: "Sí",
      cuota,
      tendencia,
      resultado,
      estadoMercado,
      elegida,
      apostable,
      apostada,
      // Hace de boleto: lo que el botón pide, se lo devuelve en elegida.
      onElegir: () => {
        avisar("onElegir");
        setElegida(true);
      },
      onQuitar: () => {
        avisar("onQuitar");
        setElegida(false);
      },
    },
    avisos,
    montaje,
    cambiarMercado: setEstadoMercado,
    cambiarResultado: setResultado,
    subir: () => {
      moverCuota(0.15);
    },
    bajar: () => {
      moverCuota(-0.15);
    },
    alternarElegida: () => {
      setElegida((e) => !e);
    },
    alternarApostable: () => {
      setApostable((a) => !a);
    },
    alternarApostada: () => {
      setApostada((a) => !a);
    },
    volverAMontar: () => {
      setMontaje((m) => m + 1);
    },
  };
}
