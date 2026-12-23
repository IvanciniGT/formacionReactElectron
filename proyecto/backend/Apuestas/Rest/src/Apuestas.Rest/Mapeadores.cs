using Apuestas.Dominio;
using Apuestas.Rest.Modelos;
using Apuestas.Servicios;
using CanalInterno = Apuestas.Invariantes.Enumerados.CanalDeVenta;

namespace Apuestas.Rest;

// Del dominio y de los modelos de los servicios a lo que viaja. Funciones puras.
internal static class Mapeadores
{
    public static TipoEventoDto ADto(this TipoEvento tipo) => new(tipo.Id, tipo.Nombre);

    public static SeleccionDto ADto(this Seleccion s) => new(s.Id, s.Descripcion, s.Cuota, s.CuotaInicial, s.Tendencia, s.Resultado);

    public static MercadoDto ADto(this Mercado m) => new(m.Id, m.Tipo, m.Grupo, m.Descripcion, m.Estado, [.. m.Selecciones.Select(ADto)]);

    public static EventoResumenDto ADto(this Evento e) =>
        new(e.Id, e.Nombre, e.FechaHora.UtcDateTime, e.Tipo.ADto(), e.Estado, e.NuevaFechaHora?.UtcDateTime, e.MercadoPrincipal?.ADto());

    public static PaginaEventosDto ADto(this PaginaEventos p) =>
        new([.. p.Eventos.Select(ADto)], p.Pagina, p.Tamano, p.Total, p.Marca, p.Instante.UtcDateTime);

    public static EventoDetalleDto ADto(this DetalleEvento d)
    {
        var e = d.Evento;
        return new(
            e.Id, e.Nombre, e.FechaHora.UtcDateTime, e.Tipo.ADto(), e.Estado, e.NuevaFechaHora?.UtcDateTime, e.MercadoPrincipal?.ADto(),
            [.. d.Grupos.Select(g => new GrupoMercadosDto(g.Clave, g.Nombre, g.NumeroMercados))], d.Marca, d.Instante.UtcDateTime);
    }

    public static MercadosDeGrupoDto ADto(this MercadosDeGrupo m) => new(m.Marca, m.Instante.UtcDateTime, [.. m.Mercados.Select(ADto)]);

    public static CambioDeCuotaDto ADto(this CuotaDeSeleccion c) => new(c.Seleccion.Id, c.MercadoId, c.Seleccion.Cuota, c.Seleccion.Tendencia);

    public static CambioDeMercadoDto ACambio(this Mercado m)
    {
        var resultados = m.Selecciones.Where(s => s.Resultado is not null).Select(s => new CambioDeResultadoDto(s.Id, s.Resultado!.Value)).ToList();
        return new(m.Id, m.Estado, resultados.Count > 0 ? resultados : null);
    }

    public static CambiosDeCuotasDto ADto(this CambiosDeCuotas c) =>
        new(c.Marca, c.Instante.UtcDateTime, [.. c.Cuotas.Select(ADto)], [.. c.Mercados.Select(ACambio)]);

    public static BoletoDto ADto(this Boleto b) => new(
        b.Id, b.Tipo, b.Importe, b.CuotaTotal, b.TotalApostado, b.GananciaPosible, b.FormalizadoEn.UtcDateTime,
        [.. b.Lineas.Select(l => new LineaBoletoDto(l.SeleccionId, l.MercadoId, l.EventoId, l.Descripcion, l.Evento, l.CuotaAceptada))],
        b.CanalDeVenta.ADto());

    // El canal interno tiene un valor más que el del contrato: «no informado» es cosa de
    // dentro, y hacia fuera se dice no diciendo nada (null).
    public static CanalDeVenta? ADto(this CanalInterno canal) => canal switch
    {
        CanalInterno.Mobile => CanalDeVenta.Mobile,
        CanalInterno.Web => CanalDeVenta.Web,
        _ => null,
    };
}
