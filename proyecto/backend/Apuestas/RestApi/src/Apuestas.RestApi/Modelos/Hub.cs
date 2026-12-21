namespace Apuestas.Rest.Modelos;

// Los mensajes del hub de tiempo real. Cada uno lleva un único argumento: uno de estos.

// desde: la marca de la respuesta con la que el frontal pintó el evento. mercados: solo
// los que tiene en pantalla; sin él, todos los del evento.
public sealed record SuscripcionDto(Guid EventoId, string Desde, IReadOnlyList<Guid>? Mercados);

public sealed record CancelacionDto(Guid EventoId);

public sealed record CambiosDto(Guid EventoId, string Marca, DateTime Instante, IReadOnlyList<CambioDeCuotaDto> Cuotas, IReadOnlyList<CambioDeMercadoDto> Mercados);
