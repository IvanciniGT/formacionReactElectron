namespace Apuestas.Dominio.Excepciones;

public sealed class MercadoNoEncontradoException(Guid mercadoId) : InvalidOperationException(string.Format(MensajesDominio.MercadoNoEncontrado, mercadoId))
{
    public Guid MercadoId { get; } = mercadoId;
}
