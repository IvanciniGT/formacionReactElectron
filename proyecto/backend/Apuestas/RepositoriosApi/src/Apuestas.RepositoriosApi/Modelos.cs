using Apuestas.Dominio;

namespace Apuestas.Repositorios;

// Qué eventos se buscan. Desde incluido, Hasta excluido.
public sealed record CriterioEventos(Guid? TipoId, EstadoEvento? Estado, DateTimeOffset Desde, DateTimeOffset Hasta, int Saltar, int Tomar);

// Una página, y cuántos hay en total con ese criterio.
public sealed record PaginaDeEventos(IReadOnlyList<Evento> Eventos, int Total);

public enum TipoCambio { Cuota, Mercado }

// Un apunte del registro de cambios: qué cambió, y con qué marca. No guarda el valor: el
// que vale es el actual, así que da igual cuántas veces se cuente el mismo cambio.
public sealed record Cambio(long Marca, Guid EventoId, Guid MercadoId, Guid? SeleccionId, TipoCambio Tipo);
