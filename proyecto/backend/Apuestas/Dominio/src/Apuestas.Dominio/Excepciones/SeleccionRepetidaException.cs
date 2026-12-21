namespace Apuestas.Dominio.Excepciones;

public sealed class SeleccionRepetidaException(Guid seleccionId) : InvalidOperationException(string.Format(MensajesDominio.SeleccionRepetida, seleccionId))
{
    public Guid SeleccionId { get; } = seleccionId;
}
