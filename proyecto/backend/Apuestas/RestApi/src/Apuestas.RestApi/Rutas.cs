namespace Apuestas.Rest;

// Dónde está cada cosa. Las rutas son parte del contrato: cambiarlas es cambiar el API, y
// por eso están aquí y no al lado del código que las atiende.
public static class RutasDeApuestas
{
    public const string Tipos = "/v1/tipos";
    public const string Eventos = "/v1/eventos";
    public const string Evento = "/v1/eventos/{eventoId}";
    public const string Mercados = "/v1/eventos/{eventoId}/mercados";
    public const string Cuotas = "/v1/eventos/{eventoId}/cuotas";
    public const string Boletos = "/v1/boletos";
    public const string HubDelCatalogo = "/v1/hubs/catalogo";
}

// El nombre de cada operación en el contrato (operationId): con él genera el frontal su
// cliente. Cambiar uno le cambia el nombre de una función.
public static class OperacionesDeApuestas
{
    public const string ListarTipos = "listarTipos";
    public const string ListarEventos = "listarEventos";
    public const string ObtenerEvento = "obtenerEvento";
    public const string ListarMercados = "listarMercados";
    public const string ObtenerCambiosDeCuotas = "obtenerCambiosDeCuotas";
    public const string ListarBoletos = "listarBoletos";
    public const string FormalizarBoleto = "formalizarBoleto";
}

// Lo que el hub manda a quien está suscrito, y lo que se le puede pedir.
public static class MensajesDelHubDelCatalogo
{
    public const string Cambios = "Cambios";
    public const string Suscribir = "Suscribir";
    public const string Cancelar = "Cancelar";
}
