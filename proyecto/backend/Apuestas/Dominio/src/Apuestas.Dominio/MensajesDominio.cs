namespace Apuestas.Dominio;

internal static class MensajesDominio
{
    public const string MercadoEnEstado = "No se puede {0} un mercado en estado {1}.";
    public const string NuevaFechaSoloAplazado = "Solo un evento aplazado tiene fecha nueva.";
    public const string UnSoloMercadoPrincipal = "Un evento tiene un solo mercado principal.";
    public const string BoletoSinSelecciones = "Un boleto tiene al menos una selección.";
    public const string SeleccionNoEncontrada = "No hay ninguna selección con id {0}.";
    public const string MercadoNoEncontrado = "No hay ningún mercado con id {0}.";
    public const string SeleccionRepetida = "La selección {0} está dos veces en el boleto.";
    public const string MercadoNoAdmiteApuestas = "El mercado {0} no admite apuestas ahora.";
    public const string CuotaCambiada = "La cuota de la selección {0} ya no es {1}: ahora es {2}.";
    public const string TodasLasSelecciones = "No se puede apostar a todas las selecciones del mercado {0}.";
}
