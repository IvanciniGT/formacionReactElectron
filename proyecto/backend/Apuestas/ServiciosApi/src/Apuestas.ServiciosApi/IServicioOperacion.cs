using Apuestas.Dominio.Excepciones;

namespace Apuestas.Servicios;

// Lo que hace el operador sobre el catálogo vivo: mover cuotas y suspender mercados. Cada
// cambio se guarda, se apunta con su marca y se anuncia a quien esté mirando el evento.
// Todavía no tiene API propio: lo usa el simulador.
public interface IServicioOperacion
{
    /// <exception cref="SeleccionNoEncontradaException">Si la selección no existe.</exception>
    Task CambiarCuota(Guid seleccionId, decimal cuota, CancellationToken cancelacion = default);

    /// <exception cref="MercadoNoEncontradoException">Si el mercado no existe.</exception>
    Task SuspenderMercado(Guid mercadoId, CancellationToken cancelacion = default);

    /// <exception cref="MercadoNoEncontradoException">Si el mercado no existe.</exception>
    Task ReabrirMercado(Guid mercadoId, CancellationToken cancelacion = default);
}
