// Lo que la consola crea una vez y dura lo que dure: el store, con los servicios dentro,
// y el enrutador.
import {
  solicitarApuestas,
  solicitarJugador,
} from "@apuestas-deportivas/boleto-estado";
import { solicitarDispositivo } from "@apuestas-deportivas/resguardos-estado";
import { useEffect, useState } from "react";
import { crearEnrutador } from "../rutas";
import { crearStore, type Servicios } from "../store/crearStore";

export function useApp(servicios: Servicios) {
  // En un estado y no en una constante del módulo: son del componente raíz, y nacen y
  // mueren con él. La función solo se ejecuta la primera vez.
  const [store] = useState(() => crearStore(servicios));
  const [enrutador] = useState(crearEnrutador);

  // Lo que el puesto necesita saber nada más abrir: a quién atiende y cuánto tiene, qué
  // apuestas llevaba hechas, y con qué impresora cuenta.
  useEffect(() => {
    store.dispatch(solicitarJugador());
    store.dispatch(solicitarApuestas());
    store.dispatch(solicitarDispositivo());
  }, [store]);

  return { store, enrutador };
}
