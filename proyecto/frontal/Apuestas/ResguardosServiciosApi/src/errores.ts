// Los errores del servicio. Dos familias, como en el de boletos: el resguardo no se ha
// podido emitir (y el motivo dice qué mirar), o el servicio no está.

// Qué ha fallado, que es lo que decide qué puede hacer el operador:
//   impresora   no ha salido papel. No se guarda copia: no se ha entregado nada
//   copia       el papel sí ha salido, pero la sala se queda sin su copia
//   resguardo   lo que se pide emitir no es un resguardo (un localizador imposible)
export type MotivoFallo = "impresora" | "copia" | "resguardo";

export class ResguardoNoEmitidoError extends Error {
  override readonly name = "ResguardoNoEmitidoError";
  constructor(
    readonly motivo: MotivoFallo,
    detalle: string,
    opciones?: ErrorOptions,
  ) {
    super(detalle, opciones);
  }
}

export class ServicioResguardosNoDisponibleError extends Error {
  override readonly name = "ServicioResguardosNoDisponibleError";
}
