namespace Apuestas.Dominio.Excepciones;

public sealed class CuotaCambiadaException(Guid seleccionId, decimal cuotaVista, decimal cuotaVigente) : InvalidOperationException(string.Format(MensajesDominio.CuotaCambiada, seleccionId, cuotaVista, cuotaVigente))
{
    public Guid SeleccionId { get; } = seleccionId;
    public decimal CuotaVista { get; } = cuotaVista;
    public decimal CuotaVigente { get; } = cuotaVigente;
}
