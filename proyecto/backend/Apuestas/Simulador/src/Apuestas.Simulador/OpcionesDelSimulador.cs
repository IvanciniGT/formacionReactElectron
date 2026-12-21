namespace Apuestas.Simulador;

// Sección «Simulador» de la configuración.
public sealed class OpcionesDelSimulador
{
    public const string Seccion = "Simulador";

    // Cada cuánto mueve una cuota (o suspende o reabre un mercado), y cada cuánto apuesta.
    public int CuotasCadaMs { get; set; } = 3000;
    public int ApuestasCadaMs { get; set; } = 8000;

    // Cuántos jugadores simulados hay apostando.
    public int Jugadores { get; set; } = 3;
}
