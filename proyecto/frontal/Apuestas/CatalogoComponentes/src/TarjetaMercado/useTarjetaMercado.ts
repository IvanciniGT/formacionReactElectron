// La lógica de la tarjeta: conecta su máquina con React, y prepara para cada selección lo que
// necesita su BotonSeleccion: si está en el boleto, si se puede elegir, si está apostada.
import type {
  EstadoMercado,
  Id,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { useState } from "react";
import type { PropsBotonSeleccion } from "../BotonSeleccion/BotonSeleccion";
import {
  alRecibir,
  EstadoMercadoTarjeta,
  MAQUINA_INICIAL,
  sePuedeElegir,
  type EntradaMercado,
  type PropiedadesMercado,
} from "./TarjetaMercado.MaquinaEstados";

// Los textos: lo que la tarjeta dice además de su nombre. Uno por estado.
const TEXTO: Readonly<
  Record<EstadoMercadoTarjeta, (p: PropiedadesMercado) => string>
> = {
  [EstadoMercadoTarjeta.SIN_DATOS]: () => "",
  [EstadoMercadoTarjeta.NO_ENCONTRADO]: () => "Mercado no disponible",
  [EstadoMercadoTarjeta.ABIERTO]: () => "",
  [EstadoMercadoTarjeta.SUSPENDIDO]: () => "Suspendido",
  [EstadoMercadoTarjeta.CERRADO]: () => "Cerrado · pendiente de resultado",
  [EstadoMercadoTarjeta.RESUELTO]: ({ ganadoras }) =>
    ganadoras.length === 0
      ? "Resuelto · sin ganadora"
      : `Ganó: ${new Intl.ListFormat("es-ES").format(ganadoras)}`,
  [EstadoMercadoTarjeta.ANULADO]: () => "Anulado · se devuelve lo apostado",
};

// Lo que ve cada botón del mercado: el de la tarjeta, no el de los datos tal cual. Si llega
// un dato viejo que la tarjeta ignora, sus botones tienen que ver lo mismo que ella.
const MERCADO_PARA_LOS_BOTONES: Readonly<
  Record<EstadoMercadoTarjeta, EstadoMercado>
> = {
  [EstadoMercadoTarjeta.SIN_DATOS]: "abierto",
  [EstadoMercadoTarjeta.NO_ENCONTRADO]: "abierto",
  [EstadoMercadoTarjeta.ABIERTO]: "abierto",
  [EstadoMercadoTarjeta.SUSPENDIDO]: "suspendido",
  [EstadoMercadoTarjeta.CERRADO]: "cerrado",
  [EstadoMercadoTarjeta.RESUELTO]: "cerrado",
  [EstadoMercadoTarjeta.ANULADO]: "anulado",
};

export interface JugadorTarjetaMercado {
  // El boleto y las apuestas del jugador: ids de selecciones. Pueden traer las de otros
  // mercados; solo cuentan las de este.
  readonly elegidas?: readonly Id[] | undefined;
  readonly apostadas?: readonly Id[] | undefined;
  // Se ha pulsado una selección para elegirla o quitarla. La tarjeta no cambia el boleto:
  // lo cambia quien lo lleva, y se lo devuelve en elegidas.
  readonly onElegir?: ((seleccionId: Id) => void) | undefined;
  readonly onQuitar?: ((seleccionId: Id) => void) | undefined;
}

export function useTarjetaMercado(
  entrada: EntradaMercado,
  { elegidas = [], apostadas = [], onElegir, onQuitar }: JugadorTarjetaMercado,
) {
  // Como en el botón: con los datos desde el primer render, y si cambian, la transición se
  // hace durante el render, no en un efecto.
  const [maquina, setMaquina] = useState(() =>
    alRecibir(MAQUINA_INICIAL, entrada),
  );
  const clave = JSON.stringify(entrada);
  const [claveAnterior, setClaveAnterior] = useState(clave);
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setMaquina(alRecibir(maquina, entrada));
  }

  const { estado, propiedades } = maquina;
  const selecciones =
    entrada.estado === "noEncontrado" ||
    estado === EstadoMercadoTarjeta.SIN_DATOS ||
    estado === EstadoMercadoTarjeta.NO_ENCONTRADO
      ? []
      : entrada.selecciones;

  // Lo que el jugador ya tiene cubierto, en el boleto o apostado: para la regla de «nunca
  // todas», las dos cosas cuentan igual.
  const cubiertas = [...elegidas, ...apostadas];
  const botones = selecciones.map(
    (s): PropsBotonSeleccion & { readonly id: Id } => ({
      id: s.id,
      descripcion: s.descripcion,
      cuota: s.cuota,
      tendencia: s.tendencia,
      resultado: s.resultado,
      estadoMercado: MERCADO_PARA_LOS_BOTONES[estado],
      elegida: elegidas.includes(s.id),
      apostable: sePuedeElegir(estado, selecciones, cubiertas, s.id),
      apostada: apostadas.includes(s.id),
      onElegir: () => onElegir?.(s.id),
      onQuitar: () => onQuitar?.(s.id),
    }),
  );

  return {
    estado,
    descripcion: propiedades.descripcion ?? "",
    texto: TEXTO[estado](propiedades),
    botones,
  };
}
