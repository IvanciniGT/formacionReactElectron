// Un ServicioEventos de mentira: lo que devuelve lo tiene en memoria, sin backend ni red. Es
// a los componentes lo que el backend fake es a la implementación HTTP: algo de lo que fiarse
// para que, si una prueba falla, sea por el componente.
//
// Cumple el contrato en lo que los componentes usan (el filtro con su ventana por defecto, la
// paginación, el instante de cada respuesta, los errores de «no existe» y de «petición
// incorrecta»), pero no tiene tiempo real: los cambios no llegan nunca.
import {
  EventoNoEncontradoError,
  PeticionIncorrectaError,
  type CambioEnEvento,
  type EventoDetalle,
  type FiltroEventos,
  type ServicioEventos,
  type TipoEvento,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { NEVER, type Observable } from "rxjs";
import { EVENTOS, HORA_DE_LOS_DATOS } from "./datos";

export interface OpcionesServicioEnMemoria {
  eventos?: readonly EventoDetalle[];
  // Lo que tarda en responder, para ver en la app de pruebas el «cargando».
  retardoMs?: number;
  // La hora del servidor, la que va en el instante de cada respuesta. Por defecto, la de los
  // datos, y avanza desde que se crea el servicio: así los eventos están en el estado que
  // dicen y las píldoras cuentan desde ahí.
  reloj?: () => Date;
}

// Los valores por defecto y los límites del contrato (openapi.yaml, parámetros pagina y
// tamano).
const TAMANO_POR_DEFECTO = 20;
const TAMANO_MAXIMO = 100;
// Sin desde ni hasta, de un mes antes a un mes después de la hora del servidor.
const VENTANA_POR_DEFECTO_MS = 30 * 24 * 60 * 60 * 1000;

function relojDesdeLosDatos(): () => Date {
  const arranque = Date.now();
  return () => new Date(HORA_DE_LOS_DATOS.getTime() + (Date.now() - arranque));
}

export function crearServicioEnMemoria({
  eventos = EVENTOS,
  retardoMs = 0,
  reloj = relojDesdeLosDatos(),
}: OpcionesServicioEnMemoria = {}): ServicioEventos {
  const responder = <T>(valor: () => T) =>
    new Promise<T>((resolver, rechazar) => {
      setTimeout(() => {
        try {
          resolver(valor());
        } catch (error) {
          rechazar(error instanceof Error ? error : new Error(String(error)));
        }
      }, retardoMs);
    });

  const buscar = (id: string) => {
    const evento = eventos.find((e) => e.id === id);
    if (!evento) throw new EventoNoEncontradoError(id);
    return { ...evento, instante: reloj() };
  };

  // El detalle lleva más que un Evento (grupos, marca, instante): en el listado solo va lo
  // de Evento.
  const resumen = ({
    grupos: _,
    marca: __,
    instante: ___,
    ...evento
  }: EventoDetalle) => evento;

  return {
    listarTipos: () =>
      responder(() => {
        const tipos = new Map<string, TipoEvento>();
        for (const { tipo } of eventos) tipos.set(tipo.id, tipo);
        return [...tipos.values()];
      }),

    listarEventos: (filtro: FiltroEventos = {}) =>
      responder(() => {
        const instante = reloj();
        const {
          pagina = 1,
          tamano = TAMANO_POR_DEFECTO,
          desde = new Date(instante.getTime() - VENTANA_POR_DEFECTO_MS),
          hasta = new Date(instante.getTime() + VENTANA_POR_DEFECTO_MS),
        } = filtro;
        if (pagina < 1)
          throw new PeticionIncorrectaError("pagina empieza en 1", "pagina");
        if (tamano < 1 || tamano > TAMANO_MAXIMO)
          throw new PeticionIncorrectaError(
            `tamano va de 1 a ${TAMANO_MAXIMO}`,
            "tamano",
          );
        const encontrados = eventos.filter(
          (e) =>
            (filtro.tipo === undefined || e.tipo.id === filtro.tipo) &&
            (filtro.estado === undefined || e.estado === filtro.estado) &&
            e.comienzo >= desde &&
            e.comienzo <= hasta,
        );
        const inicio = (pagina - 1) * tamano;
        return {
          eventos: encontrados.slice(inicio, inicio + tamano).map(resumen),
          pagina,
          tamano,
          total: encontrados.length,
          hayMas: inicio + tamano < encontrados.length,
          marca: "1",
          instante,
        };
      }),

    obtenerEvento: (id) => responder(() => buscar(id)),

    listarMercados: (id, grupo) =>
      responder(() => {
        const { mercadoPrincipal, marca, instante } = buscar(id);
        const mercados =
          mercadoPrincipal?.grupo === grupo ? [mercadoPrincipal] : [];
        return { mercados, marca, instante };
      }),

    cambios: (): Observable<CambioEnEvento> => NEVER,

    cerrar: () => Promise.resolve(),
  };
}
