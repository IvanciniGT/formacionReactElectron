namespace Apuestas.Servicios;

// Lo que los servicios de apuestas necesitan de fuera y no saben cómo se hace. Lo pone
// quien monta la aplicación.

// Avisar de un cambio del catálogo a quien esté mirando ese evento (el hub de tiempo real).
public interface INotificadorDeCambios
{
    Task Notificar(Guid eventoId, CambiosDeCuotas cambios, CancellationToken cancelacion = default);
}

// Mover el dinero de la cuenta del jugador. La cuenta es de otro servicio, el de jugadores:
// por eso no va en la misma transacción que el boleto, y existe Devolver.
public interface ICobradorDeApuestas
{
    /// <exception cref="CobroRechazadoException">Si no se le puede cobrar.</exception>
    Task Cobrar(Guid jugadorId, decimal importe, CancellationToken cancelacion = default);

    Task Devolver(Guid jugadorId, decimal importe, CancellationToken cancelacion = default);
}
