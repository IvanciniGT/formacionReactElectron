namespace Apuestas.Dominio;

// Los mismos valores, y con los mismos nombres, que el contrato del catálogo.

public enum EstadoEvento { Programado, EnJuego, Interrumpido, Finalizado, Aplazado, Cancelado }

// Solo en uno abierto se puede apostar. Suspendido es pasajero; cerrado y anulado, definitivos.
public enum EstadoMercado { Abierto, Suspendido, Cerrado, Anulado }

// Anulada: no cuenta, se devuelve lo apostado a ella.
public enum ResultadoSeleccion { Ganadora, Perdedora, Anulada }

// Hacia dónde se movió la cuota la última vez que cambió.
public enum Tendencia { Igual, Sube, Baja }

// Combinada: una sola apuesta, se aciertan todas o se pierde, y las cuotas se multiplican.
// Simples: una apuesta por línea, cada una con el importe.
public enum TipoApuesta { Combinada, Simples }
