using Apuestas.Dominio;
using Apuestas.Invariantes.Enumerados;

namespace Apuestas.Servicios;

// Desde incluido, Hasta excluido. Sin ellos, de 30 días antes a 30 días después de ahora.
public sealed record FiltroEventos(Guid? TipoId = null, EstadoEvento? Estado = null, DateTimeOffset? Desde = null, DateTimeOffset? Hasta = null, int Pagina = 1, int Tamano = 20);

// Todas las respuestas del catálogo llevan la marca (hasta qué cambio están al día) y el
// instante (la hora del servidor al darlas).
public sealed record PaginaEventos(IReadOnlyList<Evento> Eventos, int Pagina, int Tamano, int Total, string Marca, DateTimeOffset Instante);

public sealed record GrupoDeEvento(string Clave, string Nombre, int NumeroMercados);

// El evento trae solo su mercado principal; los demás se piden por grupo.
public sealed record DetalleEvento(Evento Evento, IReadOnlyList<GrupoDeEvento> Grupos, string Marca, DateTimeOffset Instante);

public sealed record MercadosDeGrupo(IReadOnlyList<Mercado> Mercados, string Marca, DateTimeOffset Instante);

public sealed record CuotaDeSeleccion(Guid MercadoId, Seleccion Seleccion);

// Las selecciones cuya cuota hay que poner al día y los mercados cuyo estado hay que poner
// al día, como están ahora.
public sealed record CambiosDeCuotas(string Marca, DateTimeOffset Instante, IReadOnlyList<CuotaDeSeleccion> Cuotas, IReadOnlyList<Mercado> Mercados);

// Lo que trae el jugador para formalizar: cuánto, y a qué, con la cuota que vio.
public sealed record NuevoBoleto(decimal Importe, IReadOnlyList<LineaNueva> Lineas, CanalDeVenta canalDeVenta);


public sealed record LineaNueva(Guid SeleccionId, decimal Cuota);
