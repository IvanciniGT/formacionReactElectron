using Apuestas.Dominio;
using Apuestas.Invariantes.Enumerados;
using Apuestas.Repositorios;

namespace Apuestas.RepositoriosPostgres.Pruebas.Integracion;

public sealed class PruebasRepositorioBoletos(BaseDeDatosDePruebas bd) : IClassFixture<BaseDeDatosDePruebas>
{
    private static readonly DateTimeOffset Ahora = new(2040, 3, 15, 12, 0, 0, TimeSpan.Zero);

    private static LineaBoleto Linea(Evento evento, Mercado mercado, int seleccion) => LineaBoleto.Reconstruir(
        mercado.Selecciones[seleccion].Id, mercado.Id, evento.Id, $"{mercado.Descripcion} · {mercado.Selecciones[seleccion].Descripcion}", evento.Nombre,
        mercado.Selecciones[seleccion].Cuota);

    private static Boleto UnBoleto(Guid jugador, DateTimeOffset cuando, params LineaBoleto[] lineas) =>
        Boleto.Reconstruir(Guid.NewGuid(), jugador, TipoApuesta.Combinada, 10m, 2.10m, 10m, 21.00m, cuando, lineas, CanalDeVenta.Mobile);

    [Fact]
    public async Task Un_boleto_guardado_se_recupera_con_sus_lineas_y_sus_cuentas()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var jugador = Guid.NewGuid();
        var boleto = Boleto.Reconstruir(
            Guid.NewGuid(), jugador, TipoApuesta.Simples, 5m, null, 10m, 27.50m, Ahora,
            [Linea(evento, evento.MercadoPrincipal!, 0), Linea(evento, evento.MercadoPrincipal!, 1)],
            // Web y no Mobile: Mobile es el valor por defecto del enumerado, y lo daría también un mapeador que no copiara el canal.
            CanalDeVenta.Web);

        await bd.Con<IRepositorioBoletos>(b => b.Guardar(boleto));
        var leido = Assert.Single(await bd.Con<IRepositorioBoletos, IReadOnlyList<Boleto>>(b => b.DeJugador(jugador)));

        Assert.Equal(boleto.Id, leido.Id);
        Assert.Equal(jugador, leido.JugadorId);
        Assert.Equal(TipoApuesta.Simples, leido.Tipo);
        Assert.Equal(5m, leido.Importe);
        Assert.Null(leido.CuotaTotal);
        Assert.Equal(10m, leido.TotalApostado);
        Assert.Equal(27.50m, leido.GananciaPosible);
        Assert.Equal(Ahora, leido.FormalizadoEn);
        Assert.Equal(CanalDeVenta.Web, leido.CanalDeVenta);
        Assert.Equal(2, leido.Lineas.Count);
        Assert.Equal(evento.MercadoPrincipal!.Selecciones[0].Id, leido.Lineas[0].SeleccionId);
        Assert.Equal(evento.MercadoPrincipal.Id, leido.Lineas[0].MercadoId);
        Assert.Equal(evento.Id, leido.Lineas[0].EventoId);
        Assert.Equal("Quién gana · 1", leido.Lineas[0].Descripcion);
        Assert.Equal("Real Madrid - FC Barcelona", leido.Lineas[0].Evento);
        Assert.Equal(2.10m, leido.Lineas[0].CuotaAceptada);
        Assert.Equal(3.40m, leido.Lineas[1].CuotaAceptada);
    }

    // Los tres, uno a uno: el más largo («NO_INFORMADO») es el que diría si la columna se
    // queda corta, y Mobile, el valor por defecto, solo se distingue de un olvido junto a los otros.
    [Theory]
    [InlineData(CanalDeVenta.Mobile)]
    [InlineData(CanalDeVenta.Web)]
    [InlineData(CanalDeVenta.NO_INFORMADO)]
    public async Task El_canal_de_venta_se_guarda_y_se_recupera_sea_cual_sea(CanalDeVenta canal)
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var jugador = Guid.NewGuid();
        var boleto = Boleto.Reconstruir(
            Guid.NewGuid(), jugador, TipoApuesta.Combinada, 10m, 2.10m, 10m, 21.00m, Ahora, [Linea(evento, evento.MercadoPrincipal!, 0)], canal);

        await bd.Con<IRepositorioBoletos>(b => b.Guardar(boleto));
        var leido = Assert.Single(await bd.Con<IRepositorioBoletos, IReadOnlyList<Boleto>>(b => b.DeJugador(jugador)));

        Assert.Equal(canal, leido.CanalDeVenta);
    }

    [Fact]
    public async Task Los_boletos_de_un_jugador_son_solo_los_suyos_y_el_ultimo_va_el_primero()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var jugador = Guid.NewGuid();
        var viejo = UnBoleto(jugador, Ahora, Linea(evento, evento.MercadoPrincipal!, 0));
        var nuevo = UnBoleto(jugador, Ahora.AddMinutes(5), Linea(evento, evento.MercadoPrincipal!, 1));
        var deOtro = UnBoleto(Guid.NewGuid(), Ahora.AddMinutes(9), Linea(evento, evento.MercadoPrincipal!, 0));
        foreach (var boleto in new[] { viejo, nuevo, deOtro })
            await bd.Con<IRepositorioBoletos>(b => b.Guardar(boleto));

        var suyos = await bd.Con<IRepositorioBoletos, IReadOnlyList<Boleto>>(b => b.DeJugador(jugador));

        Assert.Equal([nuevo.Id, viejo.Id], suyos.Select(b => b.Id));
    }

    [Fact]
    public async Task Un_jugador_sin_boletos_no_tiene_ninguno()
    {
        Assert.Empty(await bd.Con<IRepositorioBoletos, IReadOnlyList<Boleto>>(b => b.DeJugador(Guid.NewGuid())));
    }

    [Fact]
    public async Task Las_selecciones_apostadas_son_las_del_jugador_en_los_mercados_que_se_preguntan()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var principal = evento.MercadoPrincipal!;
        var goles = evento.Mercados.Single(m => !m.Principal);
        var jugador = Guid.NewGuid();
        await bd.Con<IRepositorioBoletos>(b => b.Guardar(UnBoleto(jugador, Ahora, Linea(evento, principal, 0), Linea(evento, goles, 1))));
        await bd.Con<IRepositorioBoletos>(b => b.Guardar(UnBoleto(jugador, Ahora.AddMinutes(1), Linea(evento, principal, 2))));
        await bd.Con<IRepositorioBoletos>(b => b.Guardar(UnBoleto(Guid.NewGuid(), Ahora, Linea(evento, principal, 1))));

        var delPrincipal = await bd.Con<IRepositorioBoletos, IReadOnlyCollection<Guid>>(b => b.SeleccionesApostadas(jugador, [principal.Id]));
        var deLosDos = await bd.Con<IRepositorioBoletos, IReadOnlyCollection<Guid>>(b => b.SeleccionesApostadas(jugador, [principal.Id, goles.Id]));

        // La X la apostó otro jugador: no cuenta.
        Assert.Equal(new[] { principal.Selecciones[0].Id, principal.Selecciones[2].Id }.Order(), delPrincipal.Order());
        Assert.Equal(new[] { principal.Selecciones[0].Id, principal.Selecciones[2].Id, goles.Selecciones[1].Id }.Order(), deLosDos.Order());
    }
}
