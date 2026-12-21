using System.Globalization;
using Apuestas.Dominio;
using Apuestas.Repositorios;

namespace Apuestas.Servicios;

internal sealed class ServicioCatalogo(IRepositorioCatalogo catalogo, TimeProvider reloj) : IServicioCatalogo
{
    // Sin fechas en el filtro: el último mes y el próximo.
    private static readonly TimeSpan VentanaPorDefecto = TimeSpan.FromDays(30);
    private const int TamanoMaximo = 100;

    public Task<IReadOnlyList<TipoEvento>> ListarTipos(CancellationToken cancelacion = default) =>
        catalogo.TiposConEventos(cancelacion);

    public async Task<PaginaEventos> ListarEventos(FiltroEventos filtro, CancellationToken cancelacion = default)
    {
        if (filtro.Pagina < 1)
            throw new ParametroNoValidoException("pagina", "pagina tiene que ser un entero mayor o igual que 1.");
        if (filtro.Tamano is < 1 or > TamanoMaximo)
            throw new ParametroNoValidoException("tamano", $"tamano tiene que ser un entero entre 1 y {TamanoMaximo}.");

        var ahora = reloj.GetUtcNow();
        var criterio = new CriterioEventos(
            filtro.TipoId, filtro.Estado, filtro.Desde ?? ahora - VentanaPorDefecto, filtro.Hasta ?? ahora + VentanaPorDefecto,
            (filtro.Pagina - 1) * filtro.Tamano, filtro.Tamano);
        var pagina = await catalogo.BuscarEventos(criterio, cancelacion);
        return new PaginaEventos(pagina.Eventos, filtro.Pagina, filtro.Tamano, pagina.Total, await Marca(cancelacion), ahora);
    }

    public async Task<DetalleEvento> ObtenerEvento(Guid eventoId, CancellationToken cancelacion = default)
    {
        var evento = await Exigir(eventoId, cancelacion);
        var nombres = (await catalogo.Grupos(cancelacion)).ToDictionary(g => g.Clave, g => g.Nombre);
        // En el orden en que aparecen sus mercados, que es el orden en que se enseñan.
        var grupos = evento.Mercados
            .GroupBy(m => m.Grupo)
            .Select(g => new GrupoDeEvento(g.Key, nombres.GetValueOrDefault(g.Key, g.Key), g.Count()))
            .ToList();
        return new DetalleEvento(evento, grupos, await Marca(cancelacion), reloj.GetUtcNow());
    }

    public async Task<MercadosDeGrupo> ListarMercados(Guid eventoId, string grupo, CancellationToken cancelacion = default)
    {
        var evento = await Exigir(eventoId, cancelacion);
        return new MercadosDeGrupo([.. evento.Mercados.Where(m => m.Grupo == grupo)], await Marca(cancelacion), reloj.GetUtcNow());
    }

    public async Task<CambiosDeCuotas> ObtenerCambios(
        Guid eventoId, IReadOnlyCollection<Guid>? mercados, string? desde, CancellationToken cancelacion = default)
    {
        var evento = await Exigir(eventoId, cancelacion);
        var pedidos = evento.Mercados.Where(m => mercados is null || mercados.Contains(m.Id)).ToList();
        if (desde is null)
            return Describir(pedidos.SelectMany(m => m.Selecciones.Select(s => new CuotaDeSeleccion(m.Id, s))), pedidos, await Marca(cancelacion));

        if (!long.TryParse(desde, NumberStyles.None, CultureInfo.InvariantCulture, out var marca))
            throw new ParametroNoValidoException("desde", "desde no es una marca válida.");

        // El registro dice qué cambió; el valor que se da es el de ahora.
        var cambios = await catalogo.CambiosDesde(eventoId, marca, cancelacion);
        var cuotas = cambios.Where(c => c.Tipo == TipoCambio.Cuota).Select(c => c.SeleccionId).ToHashSet();
        var deMercados = cambios.Where(c => c.Tipo == TipoCambio.Mercado).Select(c => c.MercadoId).ToHashSet();
        return Describir(
            pedidos.SelectMany(m => m.Selecciones.Where(s => cuotas.Contains(s.Id)).Select(s => new CuotaDeSeleccion(m.Id, s))),
            pedidos.Where(m => deMercados.Contains(m.Id)),
            await Marca(cancelacion));
    }

    private CambiosDeCuotas Describir(IEnumerable<CuotaDeSeleccion> cuotas, IEnumerable<Mercado> mercados, string marca) =>
        new(marca, reloj.GetUtcNow(), [.. cuotas], [.. mercados]);

    private async Task<Evento> Exigir(Guid eventoId, CancellationToken cancelacion) =>
        await catalogo.ObtenerEvento(eventoId, cancelacion) ?? throw new EventoNoEncontradoException(eventoId);

    // Opaca para quien la recibe: un texto.
    private async Task<string> Marca(CancellationToken cancelacion) =>
        (await catalogo.MarcaActual(cancelacion)).ToString(CultureInfo.InvariantCulture);
}
