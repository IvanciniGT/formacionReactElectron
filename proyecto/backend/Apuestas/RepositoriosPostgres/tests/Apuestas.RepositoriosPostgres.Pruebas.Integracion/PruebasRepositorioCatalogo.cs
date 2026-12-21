using Apuestas.Dominio;
using Apuestas.Repositorios;

namespace Apuestas.RepositoriosPostgres.Pruebas.Integracion;

public sealed class PruebasRepositorioCatalogo(BaseDeDatosDePruebas bd) : IClassFixture<BaseDeDatosDePruebas>
{
    [Fact]
    public async Task Un_evento_guardado_se_recupera_entero()
    {
        var guardado = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));

        var leido = await bd.Con<IRepositorioCatalogo, Evento?>(c => c.ObtenerEvento(guardado.Id));

        Assert.NotNull(leido);
        Assert.Equal("Real Madrid - FC Barcelona", leido.Nombre);
        Assert.Equal(Datos.Dia, leido.FechaHora);
        Assert.Equal(EstadoEvento.Programado, leido.Estado);
        Assert.Equal(guardado.Tipo.Id, leido.Tipo.Id);
        Assert.Equal("Partido de fútbol", leido.Tipo.Nombre);
        Assert.Equal(2, leido.Mercados.Count);

        var principal = Assert.Single(leido.Mercados, m => m.Principal);
        Assert.Equal("1X2", principal.Tipo);
        Assert.Equal("principales", principal.Grupo);
        Assert.Equal(EstadoMercado.Abierto, principal.Estado);
        // En el orden en que se guardaron: el 1, la X y el 2 no se pueden barajar.
        Assert.Equal(["1", "X", "2"], principal.Selecciones.Select(s => s.Descripcion));
        Assert.Equal([2.10m, 3.40m, 3.10m], principal.Selecciones.Select(s => s.Cuota));
        Assert.All(principal.Selecciones, s => Assert.Equal(Tendencia.Igual, s.Tendencia));
        Assert.All(principal.Selecciones, s => Assert.Null(s.Resultado));
    }

    [Fact]
    public async Task Un_evento_que_no_existe_no_se_encuentra()
    {
        var id = Guid.NewGuid();

        Assert.Null(await bd.Con<IRepositorioCatalogo, Evento?>(c => c.ObtenerEvento(id)));
        Assert.False(await bd.Con<IRepositorioCatalogo, bool>(c => c.ExisteEvento(id)));
    }

    [Fact]
    public async Task Un_evento_guardado_existe()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));

        Assert.True(await bd.Con<IRepositorioCatalogo, bool>(c => c.ExisteEvento(evento.Id)));
        Assert.True(await bd.Con<IRepositorioCatalogo, bool>(c => c.HayEventos()));
    }

    [Fact]
    public async Task La_busqueda_filtra_por_tipo_y_por_estado()
    {
        var tipo = Datos.UnTipo("Partido de balonmano");
        var programado = await bd.Guardar(Datos.UnEvento(tipo, "Programado SA - Rival", EstadoEvento.Programado));
        var enJuego = await bd.Guardar(Datos.UnEvento(tipo, "En Juego SA - Rival", EstadoEvento.EnJuego));
        var deOtroTipo = await bd.Guardar(Datos.UnEvento(Datos.UnTipo("Partido de waterpolo"), "Otro - Rival", EstadoEvento.EnJuego));

        var delTipo = await bd.Con<IRepositorioCatalogo, PaginaDeEventos>(c => c.BuscarEventos(Datos.Criterio(tipo: tipo.Id)));
        var delTipoEnJuego = await bd.Con<IRepositorioCatalogo, PaginaDeEventos>(c => c.BuscarEventos(Datos.Criterio(tipo: tipo.Id, estado: EstadoEvento.EnJuego)));

        Assert.Equal(2, delTipo.Total);
        Assert.Equal(new[] { programado.Id, enJuego.Id }.Order(), delTipo.Eventos.Select(e => e.Id).Order());
        Assert.DoesNotContain(delTipo.Eventos, e => e.Id == deOtroTipo.Id);
        Assert.Equal(1, delTipoEnJuego.Total);
        Assert.Equal(enJuego.Id, Assert.Single(delTipoEnJuego.Eventos).Id);
    }

    [Fact]
    public async Task La_busqueda_solo_trae_los_eventos_de_entre_las_dos_fechas()
    {
        var tipo = Datos.UnTipo("Partido de hockey");
        var antes = await bd.Guardar(Datos.UnEvento(tipo, "Antes - Rival", fecha: Datos.Dia.AddDays(-10)));
        var dentro = await bd.Guardar(Datos.UnEvento(tipo, "Dentro - Rival", fecha: Datos.Dia));
        var despues = await bd.Guardar(Datos.UnEvento(tipo, "Después - Rival", fecha: Datos.Dia.AddDays(10)));

        var pagina = await bd.Con<IRepositorioCatalogo, PaginaDeEventos>(
            c => c.BuscarEventos(Datos.Criterio(tipo: tipo.Id, desde: Datos.Dia.AddDays(-1), hasta: Datos.Dia.AddDays(1))));

        Assert.Equal(dentro.Id, Assert.Single(pagina.Eventos).Id);
        Assert.DoesNotContain(pagina.Eventos, e => e.Id == antes.Id || e.Id == despues.Id);
    }

    [Fact]
    public async Task La_busqueda_pagina_por_fecha_y_el_total_cuenta_todos()
    {
        var tipo = Datos.UnTipo("Partido de rugby");
        var primero = await bd.Guardar(Datos.UnEvento(tipo, "Primero - Rival", fecha: Datos.Dia.AddHours(1)));
        var segundo = await bd.Guardar(Datos.UnEvento(tipo, "Segundo - Rival", fecha: Datos.Dia.AddHours(2)));
        var tercero = await bd.Guardar(Datos.UnEvento(tipo, "Tercero - Rival", fecha: Datos.Dia.AddHours(3)));

        var primera = await bd.Con<IRepositorioCatalogo, PaginaDeEventos>(c => c.BuscarEventos(Datos.Criterio(tipo: tipo.Id, saltar: 0, tomar: 2)));
        var segunda = await bd.Con<IRepositorioCatalogo, PaginaDeEventos>(c => c.BuscarEventos(Datos.Criterio(tipo: tipo.Id, saltar: 2, tomar: 2)));

        Assert.Equal(3, primera.Total);
        Assert.Equal([primero.Id, segundo.Id], primera.Eventos.Select(e => e.Id));
        Assert.Equal(3, segunda.Total);
        Assert.Equal([tercero.Id], segunda.Eventos.Select(e => e.Id));
    }

    [Fact]
    public async Task Un_tipo_sin_eventos_no_sale_entre_los_tipos()
    {
        var conEventos = Datos.UnTipo("Partido de voleibol");
        var sinEventos = Datos.UnTipo("Partido de críquet");
        await bd.Guardar(Datos.UnEvento(conEventos));
        await bd.GuardarTipo(sinEventos);

        var tipos = await bd.Con<IRepositorioCatalogo, IReadOnlyList<TipoEvento>>(c => c.TiposConEventos());

        Assert.Contains(tipos, t => t.Id == conEventos.Id);
        Assert.DoesNotContain(tipos, t => t.Id == sinEventos.Id);
    }

    [Fact]
    public async Task Un_cambio_de_cuota_se_guarda_y_queda_apuntado_con_una_marca_nueva()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var mercado = evento.MercadoPrincipal!;
        var antes = await bd.Con<IRepositorioCatalogo, long>(c => c.MarcaActual());

        evento.CambiarCuota(mercado.Selecciones[0].Id, 2.35m, Datos.Validador);
        var marca = await bd.Con<IRepositorioCatalogo, long>(c => c.GuardarCambioDeCuota(evento.Id, mercado, mercado.Selecciones[0]));

        Assert.True(marca > antes);
        var leida = (await bd.Con<IRepositorioCatalogo, Evento?>(c => c.ObtenerEvento(evento.Id)))!.MercadoPrincipal!.Selecciones[0];
        Assert.Equal(2.35m, leida.Cuota);
        Assert.Equal(2.10m, leida.CuotaInicial);
        Assert.Equal(Tendencia.Sube, leida.Tendencia);

        var cambio = Assert.Single(await bd.Con<IRepositorioCatalogo, IReadOnlyList<Cambio>>(c => c.CambiosDesde(evento.Id, antes)));
        Assert.Equal(new Cambio(marca, evento.Id, mercado.Id, mercado.Selecciones[0].Id, TipoCambio.Cuota), cambio);
        // Desde la marca del propio cambio ya no queda nada por contar.
        Assert.Empty(await bd.Con<IRepositorioCatalogo, IReadOnlyList<Cambio>>(c => c.CambiosDesde(evento.Id, marca)));
    }

    [Fact]
    public async Task Los_cambios_de_un_evento_no_aparecen_en_otro()
    {
        var uno = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var otro = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var antes = await bd.Con<IRepositorioCatalogo, long>(c => c.MarcaActual());

        uno.CambiarCuota(uno.MercadoPrincipal!.Selecciones[1].Id, 3.00m, Datos.Validador);
        await bd.Con<IRepositorioCatalogo, long>(c => c.GuardarCambioDeCuota(uno.Id, uno.MercadoPrincipal!, uno.MercadoPrincipal!.Selecciones[1]));

        Assert.Empty(await bd.Con<IRepositorioCatalogo, IReadOnlyList<Cambio>>(c => c.CambiosDesde(otro.Id, antes)));
    }

    [Fact]
    public async Task Suspender_un_mercado_se_guarda_y_queda_apuntado()
    {
        var evento = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var mercado = evento.Mercados.Single(m => !m.Principal);
        var antes = await bd.Con<IRepositorioCatalogo, long>(c => c.MarcaActual());

        evento.SuspenderMercado(mercado.Id);
        var marca = await bd.Con<IRepositorioCatalogo, long>(c => c.GuardarCambioDeMercado(evento.Id, mercado));

        var leido = (await bd.Con<IRepositorioCatalogo, Evento?>(c => c.ObtenerEvento(evento.Id)))!.Mercados.Single(m => m.Id == mercado.Id);
        Assert.Equal(EstadoMercado.Suspendido, leido.Estado);
        var cambio = Assert.Single(await bd.Con<IRepositorioCatalogo, IReadOnlyList<Cambio>>(c => c.CambiosDesde(evento.Id, antes)));
        Assert.Equal(new Cambio(marca, evento.Id, mercado.Id, null, TipoCambio.Mercado), cambio);
    }

    [Fact]
    public async Task Se_encuentra_el_evento_de_un_mercado_y_los_de_unas_selecciones()
    {
        var uno = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        var otro = await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));
        await bd.Guardar(Datos.UnEvento(Datos.UnTipo()));

        var deMercado = await bd.Con<IRepositorioCatalogo, Evento?>(c => c.EventoDeMercado(otro.MercadoPrincipal!.Id));
        var deSelecciones = await bd.Con<IRepositorioCatalogo, IReadOnlyList<Evento>>(
            c => c.EventosDeSelecciones([uno.MercadoPrincipal!.Selecciones[0].Id, otro.Mercados.Single(m => !m.Principal).Selecciones[1].Id, Guid.NewGuid()]));

        Assert.Equal(otro.Id, deMercado!.Id);
        Assert.Equal(new[] { uno.Id, otro.Id }.Order(), deSelecciones.Select(e => e.Id).Order());
        Assert.Null(await bd.Con<IRepositorioCatalogo, Evento?>(c => c.EventoDeMercado(Guid.NewGuid())));
    }
}
