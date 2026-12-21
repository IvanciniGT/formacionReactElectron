using System.Text.Json.Serialization;
using Apuestas.Dominio;

namespace Apuestas.Rest.Modelos;

// Lo que viaja por HTTP: el contrato. No es el dominio, aunque se le parezca: aquí están
// los nombres y la forma que ve el frontal, y cambiarlos es cambiar el contrato. Los
// mapeadores pasan del dominio a esto.
//
// Los enumerados son los del dominio, y viajan como texto con la primera en minúscula
// (enJuego). Las fechas, en UTC.

public sealed record TipoEventoDto(Guid Id, string Nombre);

// resultado: null hasta que el mercado se cierra (o se anula) y se sabe. Viaja siempre.
public sealed record SeleccionDto(Guid Id, string Descripcion, decimal Cuota, decimal CuotaInicial, Tendencia Tendencia, ResultadoSeleccion? Resultado);

public sealed record MercadoDto(Guid Id, string Tipo, string Grupo, string Descripcion, EstadoMercado Estado, IReadOnlyList<SeleccionDto> Selecciones);

public sealed record GrupoMercadosDto(string Clave, string Nombre, int NumeroMercados);

public record EventoResumenDto(
    Guid Id,
    string Nombre,
    DateTime FechaHora,
    TipoEventoDto Tipo,
    EstadoEvento Estado,
    // Solo en un aplazado, si ya se sabe: si no, no viaja.
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] DateTime? NuevaFechaHora,
    MercadoDto? MercadoPrincipal);

public sealed record EventoDetalleDto(
    Guid Id, string Nombre, DateTime FechaHora, TipoEventoDto Tipo, EstadoEvento Estado, DateTime? NuevaFechaHora, MercadoDto? MercadoPrincipal,
    IReadOnlyList<GrupoMercadosDto> Grupos, string Marca, DateTime Instante)
    : EventoResumenDto(Id, Nombre, FechaHora, Tipo, Estado, NuevaFechaHora, MercadoPrincipal);

public sealed record PaginaEventosDto(IReadOnlyList<EventoResumenDto> Elementos, int Pagina, int Tamano, int Total, string Marca, DateTime Instante);

public sealed record MercadosDeGrupoDto(string Marca, DateTime Instante, IReadOnlyList<MercadoDto> Mercados);

public sealed record CambioDeCuotaDto(Guid SeleccionId, Guid MercadoId, decimal Cuota, Tendencia Tendencia);

public sealed record CambioDeResultadoDto(Guid SeleccionId, ResultadoSeleccion Resultado);

// resultados: los que ya se saben, todos. Sin ninguno, no viaja.
public sealed record CambioDeMercadoDto(
    Guid MercadoId,
    EstadoMercado Estado,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<CambioDeResultadoDto>? Resultados);

public sealed record CambiosDeCuotasDto(string Marca, DateTime Instante, IReadOnlyList<CambioDeCuotaDto> Cuotas, IReadOnlyList<CambioDeMercadoDto> Mercados);
