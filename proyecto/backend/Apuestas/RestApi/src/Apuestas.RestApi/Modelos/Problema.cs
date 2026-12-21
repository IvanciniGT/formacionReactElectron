using System.Text.Json.Serialization;

namespace Apuestas.Rest.Modelos;

// Un error, como dice el RFC 9457 (application/problem+json), con lo propio de este API:
// el código, que es por lo que decide quien lo recibe (no por el status), y los datos de
// cada código. Lo que no toca, no viaja.
public sealed record ProblemaDto(
    string Type,
    string Title,
    int Status,
    string Codigo,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Detail = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Parametro = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EventoId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? MercadoId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? SeleccionId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] decimal? CuotaVigente = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<ErrorDeCampoDto>? Errores = null);

public sealed record ErrorDeCampoDto(string Campo, string Mensaje);
