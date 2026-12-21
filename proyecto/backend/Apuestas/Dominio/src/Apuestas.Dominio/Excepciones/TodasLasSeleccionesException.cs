namespace Apuestas.Dominio.Excepciones;

public sealed class TodasLasSeleccionesException(Guid mercadoId) : InvalidOperationException(string.Format(MensajesDominio.TodasLasSelecciones, mercadoId))
{
    public Guid MercadoId { get; } = mercadoId;
}
