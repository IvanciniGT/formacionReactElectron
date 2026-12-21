// Lo que la aplicación crea una vez y dura lo que dure: los servicios, con la
// configuración de este entorno, y el store, con ellos dentro.
import {
  solicitarApuestas,
  solicitarJugador,
} from "@apuestas-deportivas/boleto-estado";
import { crearServicioBoletos } from "@apuestas-deportivas/boleto-servicios-impl";
import { crearServicioEventos } from "@apuestas-deportivas/catalogo-servicios-impl";
import { useEffect, useState } from "react";
import { configuracion } from "../configuracion";
import { crearStore } from "../store/crearStore";

export function useApp() {
  // En un estado y no en una constante del módulo: el store es del componente raíz, y
  // nace y muere con él. La función solo se ejecuta la primera vez.
  const [store] = useState(() =>
    crearStore({
      eventos: crearServicioEventos(configuracion.eventos),
      boletos: crearServicioBoletos(configuracion.boletos),
    }),
  );

  // Lo que la aplicación necesita saber del jugador nada más arrancar: quién es y cuánto
  // tiene, y qué apuestas llevaba hechas. El catálogo lo pide cada página cuando lo enseña.
  useEffect(() => {
    store.dispatch(solicitarJugador());
    store.dispatch(solicitarApuestas());
  }, [store]);

  return { store };
}
