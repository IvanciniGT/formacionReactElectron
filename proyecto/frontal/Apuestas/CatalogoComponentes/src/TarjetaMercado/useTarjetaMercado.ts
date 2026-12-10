// La lógica de la tarjeta: conecta su máquina con React. Le pasa lo que llega de fuera (el
// mercado, y lo del jugador) y las pulsaciones de sus botones, y saca de sus propiedades lo
// que necesita cada BotonSeleccion: si está en el boleto, si se puede elegir, si está
// apostada. Aquí no se decide nada de eso: lo decide la máquina.
import type {
  EstadoMercado,
  Id,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { useState } from "react";
import type { PropsBotonSeleccion } from "../BotonSeleccion/BotonSeleccion";
import {
  alElegir,
  alQuitar,
  alRecibir,
  alRecibirBoleto,
  EstadoMercadoTarjeta,
  MAQUINA_INICIAL,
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
  // Aquello a lo que el jugador ya apostó: ids de selecciones. Solo se sabe fuera. Puede
  // traer las de otros mercados; solo cuentan las de este.
  readonly apostadas?: readonly Id[] | undefined;
  // El boleto. Las elegidas las lleva la tarjeta; quien tenga el boleto entero puede
  // pasárselas para cambiarlas desde fuera (quitar una, vaciarlo). Si no se pasan, la
  // tarjeta funciona sola.
  readonly elegidas?: readonly Id[] | undefined;
  // La tarjeta ha elegido o quitado una selección: ya lo ha hecho, y avisa. Si la regla no
  // deja elegirla, ni lo hace ni avisa.
  readonly onElegir?: ((seleccionId: Id) => void) | undefined;
  readonly onQuitar?: ((seleccionId: Id) => void) | undefined;
}

export function useTarjetaMercado(
  entrada: EntradaMercado,
  { elegidas, apostadas, onElegir, onQuitar }: JugadorTarjetaMercado,
) {
  // Como en el botón: con los datos desde el primer render, y si cambian, la transición se
  // hace durante el render, no en un efecto.
  const [maquina, setMaquina] = useState(() =>
    alRecibirBoleto(alRecibir(MAQUINA_INICIAL, entrada), {
      elegidas,
      apostadas,
    }),
  );
  // Si cambia el mercado o lo del jugador, las dos transiciones, y en ese orden: lo del
  // jugador va selección a selección, así que cuando llegan selecciones nuevas (o el
  // mercado vuelve después de perderse) hay que volver a decírselo.
  const clave = JSON.stringify([entrada, elegidas ?? null, apostadas ?? null]);
  const [claveAnterior, setClaveAnterior] = useState(clave);
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setMaquina(
      alRecibirBoleto(alRecibir(maquina, entrada), { elegidas, apostadas }),
    );
  }

  // Una pulsación es una transición de la tarjeta. Solo si la máquina la deja se avisa
  // fuera: la regla de «nunca todas» se cumple aquí, no en quien escucha.
  const elegir = (id: Id) => {
    if (alElegir(maquina, id) === maquina) return;
    setMaquina((m) => alElegir(m, id));
    onElegir?.(id);
  };
  const quitar = (id: Id) => {
    if (alQuitar(maquina, id) === maquina) return;
    setMaquina((m) => alQuitar(m, id));
    onQuitar?.(id);
  };

  const { estado, propiedades } = maquina;
  const selecciones =
    entrada.estado === "noEncontrado" ||
    estado === EstadoMercadoTarjeta.SIN_DATOS ||
    estado === EstadoMercadoTarjeta.NO_ENCONTRADO
      ? []
      : entrada.selecciones;

  // Lo del jugador con cada selección ya está escrito en la máquina. Una selección que la
  // máquina no tiene (llegó con un dato viejo que ignoró) no se puede elegir.
  const delJugador = (id: Id) =>
    propiedades.selecciones.find((s) => s.id === id);
  const botones = selecciones.map(
    (s): PropsBotonSeleccion & { readonly id: Id } => ({
      id: s.id,
      descripcion: s.descripcion,
      cuota: s.cuota,
      tendencia: s.tendencia,
      resultado: s.resultado,
      estadoMercado: MERCADO_PARA_LOS_BOTONES[estado],
      elegida: delJugador(s.id)?.elegida ?? false,
      apostable: delJugador(s.id)?.apostable ?? false,
      apostada: delJugador(s.id)?.apostada ?? false,
      onElegir: () => {
        elegir(s.id);
      },
      onQuitar: () => {
        quitar(s.id);
      },
    }),
  );

  return {
    estado,
    descripcion: propiedades.descripcion ?? "",
    texto: TEXTO[estado](propiedades),
    botones,
  };
}
