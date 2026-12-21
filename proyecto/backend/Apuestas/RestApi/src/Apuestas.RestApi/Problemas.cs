namespace Apuestas.Rest;

// Los errores viajan como application/problem+json (RFC 9457) con un código, que es por lo
// que decide quien lo recibe (no por el status). Estos son todos los que hay.
public static class CodigosDeProblema
{
    public const string TipoDeContenido = "application/problem+json";

    public const string EventoNoEncontrado = "EventoNoEncontrado";
    public const string ParametroNoValido = "ParametroNoValido";
    public const string PeticionNoValida = "PeticionNoValida";
    // Al formalizar un boleto. 409: algo ha cambiado desde que el jugador lo hizo, y puede
    // volver a intentarlo viendo lo de ahora.
    public const string CuotaCambiada = "CuotaCambiada";
    public const string MercadoNoAdmiteApuestas = "MercadoNoAdmiteApuestas";
    public const string SaldoInsuficiente = "SaldoInsuficiente";
    public const string JugadorNoPuedeApostar = "JugadorNoPuedeApostar";
    // 422: el boleto no se puede formalizar nunca tal como viene.
    public const string SeleccionNoEncontrada = "SeleccionNoEncontrada";
    public const string SeleccionRepetida = "SeleccionRepetida";
    public const string TodasLasSelecciones = "TodasLasSelecciones";
    public const string BoletoNoValido = "BoletoNoValido";
}
