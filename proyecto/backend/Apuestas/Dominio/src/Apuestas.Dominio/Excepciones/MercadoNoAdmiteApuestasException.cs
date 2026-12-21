namespace Apuestas.Dominio.Excepciones;

public sealed class MercadoNoAdmiteApuestasException(Guid mercadoId) : InvalidOperationException(string.Format(MensajesDominio.MercadoNoAdmiteApuestas, mercadoId))
{
    public Guid MercadoId { get; } = mercadoId;
}
