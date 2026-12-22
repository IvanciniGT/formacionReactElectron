using Apuestas.Dominio;

namespace Apuestas.Repositorios.Postgres.Modelo;

// De las filas al dominio, y del dominio a las filas. Funciones puras.
internal static class Mapeadores
{
    public static TipoEvento ADominio(this TipoEventoBd fila) => TipoEvento.Reconstruir(fila.Clave, fila.Nombre);

    public static GrupoMercados ADominio(this GrupoBd fila) => GrupoMercados.Reconstruir(fila.Clave, fila.Nombre);

    public static Seleccion ADominio(this SeleccionBd fila) =>
        Seleccion.Reconstruir(fila.Clave, fila.Descripcion, fila.Cuota, fila.CuotaInicial, fila.Tendencia, fila.Resultado);

    public static Mercado ADominio(this MercadoBd fila) => Mercado.Reconstruir(
        fila.Clave, fila.Tipo, fila.Grupo, fila.Descripcion, fila.Estado, fila.Principal,
        fila.Selecciones.OrderBy(s => s.Orden).Select(ADominio));

    // Con los mercados que traiga la fila: todos, o solo el principal, según se haya pedido.
    public static Evento ADominio(this EventoBd fila) => Evento.Reconstruir(
        fila.Clave, fila.Nombre, fila.FechaHora, fila.NuevaFechaHora, fila.Tipo.ADominio(), fila.Estado,
        fila.Mercados.OrderBy(m => m.Orden).Select(ADominio));

    public static Boleto ADominio(this BoletoBd fila) => Boleto.Reconstruir(
        fila.Clave, fila.JugadorId, fila.Tipo, fila.Importe, fila.CuotaTotal, fila.TotalApostado, fila.GananciaPosible, fila.FormalizadoEn,
        fila.Lineas.OrderBy(l => l.Orden).Select(l =>
            LineaBoleto.Reconstruir(l.SeleccionId, l.MercadoId, l.EventoId, l.Descripcion, l.Evento, l.CuotaAceptada)),
            fila.CanalDeVenta);

    public static BoletoBd AFila(this Boleto boleto) => new()
    {
        Clave = boleto.Id,
        JugadorId = boleto.JugadorId,
        Tipo = boleto.Tipo,
        Importe = boleto.Importe,
        CuotaTotal = boleto.CuotaTotal,
        TotalApostado = boleto.TotalApostado,
        GananciaPosible = boleto.GananciaPosible,
        FormalizadoEn = boleto.FormalizadoEn,
        CanalDeVenta = boleto.CanalDeVenta,
        Lineas = [.. boleto.Lineas.Select((linea, orden) => new LineaBoletoBd
        {
            SeleccionId = linea.SeleccionId,
            MercadoId = linea.MercadoId,
            EventoId = linea.EventoId,
            Descripcion = linea.Descripcion,
            Evento = linea.Evento,
            CuotaAceptada = linea.CuotaAceptada,
            Orden = orden,
        })],
    };

    public static MercadoBd AFila(this Mercado mercado, int orden) => new()
    {
        Clave = mercado.Id,
        Tipo = mercado.Tipo,
        Grupo = mercado.Grupo,
        Descripcion = mercado.Descripcion,
        Estado = mercado.Estado,
        Principal = mercado.Principal,
        Orden = orden,
        Selecciones = [.. mercado.Selecciones.Select((seleccion, n) => new SeleccionBd
        {
            Clave = seleccion.Id,
            Descripcion = seleccion.Descripcion,
            Cuota = seleccion.Cuota,
            CuotaInicial = seleccion.CuotaInicial,
            Tendencia = seleccion.Tendencia,
            Resultado = seleccion.Resultado,
            Orden = n,
        })],
    };
}
