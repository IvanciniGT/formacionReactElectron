// Del modelo del servidor al del frontal. El único sitio donde se conocen los dos.
import type {
  BoletoServidor,
  JugadorServidor,
  NuevoBoletoServidor,
} from "@apuestas-deportivas/api-modelos-servidor";
import type {
  BoletoFormalizado,
  Jugador,
  NuevoBoleto,
} from "@apuestas-deportivas/boleto-servicios-api";

export const aJugador = (j: JugadorServidor): Jugador => ({
  id: j.id,
  nombre: j.nombre,
  apellidos: j.apellidos,
  estado: j.estado,
  saldo: j.saldo,
});

export const aBoleto = (b: BoletoServidor): BoletoFormalizado => ({
  id: b.id,
  tipo: b.tipo,
  importe: b.importe,
  cuotaTotal: b.cuotaTotal ?? null,
  totalApostado: b.totalApostado,
  ganancia: b.gananciaPosible,
  formalizadoEn: new Date(b.formalizadoEn),
  lineas: b.lineas.map((l) => ({
    seleccionId: l.seleccionId,
    mercadoId: l.mercadoId,
    eventoId: l.eventoId,
    descripcion: l.descripcion,
    evento: l.evento,
    cuota: l.cuota,
  })),
  canalDeVenta: b.canalDeVenta ?? null,
});

export const aNuevoBoletoServidor = (n: NuevoBoleto): NuevoBoletoServidor => ({
  importe: n.importe,
  lineas: n.lineas.map((l) => ({ seleccionId: l.seleccionId, cuota: l.cuota })),
  canalDeVenta: n.canalDeVenta ?? null,
});
