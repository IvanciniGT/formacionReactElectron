// La lógica de la bandeja: conecta su máquina con React. Como en el botón y en la tarjeta,
// la máquina va en un useState, con los datos desde el primer render, y si cambian, la
// transición se hace durante el render.
import type { ApuestaGuardada } from "@apuestas-deportivas/boleto-estado";
import { useState } from "react";
import {
  alAbrir,
  alCerrar,
  alRecibir,
  EstadoBandeja,
  MAQUINA_INICIAL,
} from "./BandejaBoletos.MaquinaEstados";

export function useBandejaBoletos(apuestas: readonly ApuestaGuardada[]) {
  const [maquina, setMaquina] = useState(() =>
    alRecibir(MAQUINA_INICIAL, apuestas),
  );
  // Los boletos guardados no cambian por dentro: basta con saber cuáles son.
  const clave = apuestas.map((a) => a.id).join("\n");
  const [claveAnterior, setClaveAnterior] = useState(clave);
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setMaquina(alRecibir(maquina, apuestas));
  }

  const { estado, propiedades } = maquina;

  return {
    estado,
    vacia: estado === EstadoBandeja.VACIA,
    titulo: propiedades.titulo,
    aLaVista: propiedades.aLaVista,
    textoDebajo: propiedades.textoDebajo,
    abierta: propiedades.abierta,
    alAbrir: (id: string) => {
      setMaquina((m) => alAbrir(m, id));
    },
    alCerrar: () => {
      setMaquina(alCerrar);
    },
  };
}
