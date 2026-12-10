// La lógica del panel: conecta su máquina con React. Le dice cuándo cambian las
// selecciones y cuándo el jugador se quiere ir, y le pasa lo que hace el jugador con él.
import { useEffect, useRef, useState } from "react";
import {
  alRecibir,
  crearPanel,
  EstadoPanel,
  MAQUINA_INICIAL,
  TransicionPanel as T,
  type Panel,
} from "./PanelBoleto.MaquinaEstados";

export interface AvisosPanelBoleto {
  // El jugador ha visto el aviso y se queda.
  readonly onQuedarse?: (() => void) | undefined;
  // Tira el boleto y se va: quien lleva las selecciones las vacía y le deja marchar.
  readonly onDescartar?: (() => void) | undefined;
}

export function usePanelBoleto(
  // Las selecciones del boleto, por su id: solo importa cuáles son, para saber si cambian.
  seleccionIds: readonly string[],
  saliendo: boolean,
  avisos: AvisosPanelBoleto,
) {
  const pendientes = seleccionIds.length;
  // Nace escondido, como su máquina: si hay selecciones, sale en cuanto se lo dicen.
  const [maquina, setMaquina] = useState(MAQUINA_INICIAL);
  const panelRef = useRef<Panel | null>(null);

  const avisosRef = useRef(avisos);
  const pendientesRef = useRef(pendientes);
  useEffect(() => {
    avisosRef.current = avisos;
    pendientesRef.current = pendientes;
  });

  // Como en el boleto: la máquina vive lo que el componente en el DOM, y nace en un efecto
  // por StrictMode.
  useEffect(() => {
    const panel = crearPanel(setMaquina);
    panelRef.current = panel;
    return () => {
      panelRef.current = null;
      panel.ejecutar(T.DESTRUIR);
    };
  }, []);

  // Cambian las selecciones: se le dice a la máquina, y ella decide si es noticia.
  const clave = seleccionIds.join("\n");
  useEffect(() => {
    if (panelRef.current !== null) {
      alRecibir(panelRef.current, pendientesRef.current);
    }
  }, [clave]);

  // El jugador se va (lo dice quien sabe de navegación) o deja de irse.
  useEffect(() => {
    const panel = panelRef.current;
    if (panel === null) return;
    if (saliendo) panel.ejecutarSiSePuede(T.AVISAR);
    else panel.ejecutarSiSePuede(T.QUEDARSE);
  }, [saliendo]);

  const { estado, propiedades } = maquina;
  const ejecutar = (transicion: typeof T.MOSTRAR) => {
    panelRef.current?.ejecutarSiSePuede(transicion);
  };

  return {
    estado,
    oculto: estado === EstadoPanel.OCULTO,
    avisando: estado === EstadoPanel.AVISANDO,
    pendientes: propiedades.pendientes ?? 0,
    // Los que todavía cuelgan de la impresora no han caído a la bandeja.
    colgados: propiedades.colgados,
    alColgar: () => {
      ejecutar(T.COLGAR);
    },
    alDescolgar: () => {
      ejecutar(T.DESCOLGAR);
    },
    textoPendientes:
      propiedades.pendientes === 1
        ? "Tienes 1 selección en el boleto"
        : `Tienes ${propiedades.pendientes ?? 0} selecciones en el boleto`,
    alMostrar: () => {
      ejecutar(T.MOSTRAR);
    },
    alOcultar: () => {
      ejecutar(T.OCULTAR);
    },
    alAtender: () => {
      ejecutar(T.ATENDER);
    },
    alDesatender: () => {
      ejecutar(T.DESATENDER);
    },
    alQuedarse: () => {
      ejecutar(T.QUEDARSE);
      avisosRef.current.onQuedarse?.();
    },
    alDescartar: () => {
      ejecutar(T.DESCARTAR);
      avisosRef.current.onDescartar?.();
    },
  };
}
