namespace Apuestas.Dominio.Excepciones;

public sealed class SeleccionNoEncontradaException(Guid seleccionId) : InvalidOperationException(string.Format(MensajesDominio.SeleccionNoEncontrada, seleccionId))
{
    public Guid SeleccionId { get; } = seleccionId;
}
