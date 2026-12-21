using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasEvento
{
    private static readonly Guid Id = new("00000000-0000-0000-0000-0000000000e1");
    private static readonly DateTimeOffset Fecha = new(2040, 3, 17, 21, 0, 0, TimeSpan.Zero);

    private static Mercado Principal() =>
        Mercado.Reconstruir(Guid.NewGuid(), "1X2", "principales", "Quién gana", EstadoMercado.Abierto, true, [UnaSeleccion("Empate", 3.40m)]);

    private static Evento Un(
        Guid? id = null, string nombre = "Madrid x Barça", DateTimeOffset? fechaHora = null, DateTimeOffset? nuevaFechaHora = null,
        EstadoEvento estado = EstadoEvento.Programado, params Mercado[] mercados) =>
        Evento.Reconstruir(id ?? Id, nombre, fechaHora ?? Fecha, nuevaFechaHora, Futbol(), estado, mercados);

    [Fact]
    public void Reconstruido_conserva_lo_guardado()
    {
        var tipo = TipoEvento.Reconstruir(new Guid("00000000-0000-0000-0000-0000000000f1"), "Partido de fútbol");
        var ganador = Principal();
        var goles = UnMercado(UnaSeleccion("Más de 2,5", 1.90m), UnaSeleccion("Menos de 2,5", 1.90m));

        var evento = Evento.Reconstruir(Id, "Madrid x Barça", Fecha, Fecha.AddDays(7), tipo, EstadoEvento.Aplazado, [ganador, goles]);

        Assert.Equal(new Guid("00000000-0000-0000-0000-0000000000e1"), evento.Id);
        Assert.Equal("Madrid x Barça", evento.Nombre);
        Assert.Equal(new DateTimeOffset(2040, 3, 17, 21, 0, 0, TimeSpan.Zero), evento.FechaHora);
        Assert.Equal(new DateTimeOffset(2040, 3, 24, 21, 0, 0, TimeSpan.Zero), evento.NuevaFechaHora);
        Assert.Same(tipo, evento.Tipo);
        Assert.Equal(EstadoEvento.Aplazado, evento.Estado);
        Assert.Equal([ganador, goles], evento.Mercados);
        Assert.Empty(CamposConError(evento));
    }

    // Los mercados solo cambian a través de su evento: ni añadiendo a la lista con que se
    // reconstruyó ni a la que enseña.
    [Fact]
    public void Sus_mercados_no_se_pueden_tocar_desde_fuera()
    {
        var mercados = new List<Mercado> { Principal() };
        var evento = Evento.Reconstruir(Id, "Madrid x Barça", Fecha, null, Futbol(), EstadoEvento.Programado, mercados);

        mercados.Add(UnMercado(UnaSeleccion("Sí", 1.50m)));

        Assert.Single(evento.Mercados);
        Assert.Throws<NotSupportedException>(Assert.IsAssignableFrom<ICollection<Mercado>>(evento.Mercados).Clear);
        Assert.Single(evento.Mercados);
    }

    [Theory]
    [InlineData(EstadoEvento.Programado, true)]
    [InlineData(EstadoEvento.EnJuego, true)]
    [InlineData(EstadoEvento.Interrumpido, true)]
    [InlineData(EstadoEvento.Finalizado, false)]
    [InlineData(EstadoEvento.Aplazado, false)]
    [InlineData(EstadoEvento.Cancelado, false)]
    public void Admite_apuestas_mientras_se_pueda_jugar(EstadoEvento estado, bool admite) =>
        Assert.Equal(admite, Un(estado: estado).AdmiteApuestas);

    [Fact]
    public void El_mercado_principal_es_el_marcado_como_tal_este_donde_este()
    {
        var goles = UnMercado(UnaSeleccion("Más de 2,5", 1.90m));
        var ganador = Principal();

        var evento = Un(mercados: [goles, ganador, UnMercado(UnaSeleccion("Sí", 1.50m))]);

        Assert.Same(ganador, evento.MercadoPrincipal);
    }

    [Fact]
    public void Sin_ningun_mercado_marcado_no_hay_principal()
    {
        Assert.Null(Un(mercados: [UnMercado(UnaSeleccion("Sí", 1.50m))]).MercadoPrincipal);
        Assert.Null(Un().MercadoPrincipal);
    }

    [Fact]
    public void Busca_un_mercado_por_su_id()
    {
        var ganador = Principal();
        var goles = UnMercado(UnaSeleccion("Más de 2,5", 1.90m));
        var evento = Un(mercados: [ganador, goles]);

        Assert.Same(goles, evento.Buscar(goles.Id));
        Assert.Same(ganador, evento.Buscar(ganador.Id));
        Assert.Null(evento.Buscar(Guid.NewGuid()));
    }

    [Fact]
    public void Dice_de_que_mercado_es_una_seleccion()
    {
        var mas = UnaSeleccion("Más de 2,5", 1.90m);
        var menos = UnaSeleccion("Menos de 2,5", 1.90m);
        var ganador = Principal();
        var goles = UnMercado(mas, menos);
        var evento = Un(mercados: [ganador, goles]);

        Assert.Same(goles, evento.MercadoDe(menos.Id));
        Assert.Same(ganador, evento.MercadoDe(ganador.Selecciones[0].Id));
        Assert.Null(evento.MercadoDe(Guid.NewGuid()));
        // El id de un mercado no es el de una selección.
        Assert.Null(evento.MercadoDe(goles.Id));
    }

    [Fact]
    public void Necesita_identificador_fecha_y_tipo()
    {
        Assert.Equal(["Id"], CamposConError(Un(id: Guid.Empty)));
        Assert.Equal(["FechaHora"], CamposConError(Evento.Reconstruir(Id, "Madrid x Barça", default, null, Futbol(), EstadoEvento.Programado, [])));
        Assert.Equal(["Tipo"], CamposConError(Evento.Reconstruir(Id, "Madrid x Barça", Fecha, null, null!, EstadoEvento.Programado, [])));
    }

    [Fact]
    public void Su_nombre_tiene_entre_3_y_100_caracteres()
    {
        Assert.Equal(["Nombre"], CamposConError(Un(nombre: "")));
        Assert.Equal(["Nombre"], CamposConError(Un(nombre: "AB")));
        Assert.Empty(CamposConError(Un(nombre: "ABC")));
        Assert.Empty(CamposConError(Un(nombre: new string('a', 100))));
        Assert.Equal(["Nombre"], CamposConError(Un(nombre: new string('a', 101))));
    }

    [Fact]
    public void Su_estado_tiene_que_ser_uno_de_los_del_catalogo()
    {
        Assert.Empty(CamposConError(Un(estado: EstadoEvento.Cancelado)));
        Assert.Equal(["Estado"], CamposConError(Un(estado: (EstadoEvento)6)));
        Assert.Equal(["Estado"], CamposConError(Un(estado: (EstadoEvento)(-1))));
    }

    // FechaHora sigue siendo la original: la nueva solo existe si se aplazó.
    [Theory]
    [InlineData(EstadoEvento.Programado)]
    [InlineData(EstadoEvento.EnJuego)]
    [InlineData(EstadoEvento.Interrumpido)]
    [InlineData(EstadoEvento.Finalizado)]
    [InlineData(EstadoEvento.Cancelado)]
    public void Solo_un_aplazado_tiene_fecha_nueva(EstadoEvento estado)
    {
        var error = Assert.Single(Validador.Validar(Un(nuevaFechaHora: Fecha.AddDays(7), estado: estado)));

        Assert.Equal("NuevaFechaHora", error.Campo);
        Assert.Equal("Solo un evento aplazado tiene fecha nueva.", error.Mensaje);
    }

    [Fact]
    public void Un_aplazado_puede_tener_fecha_nueva_o_no_saberla_todavia()
    {
        Assert.Empty(CamposConError(Un(nuevaFechaHora: Fecha.AddDays(7), estado: EstadoEvento.Aplazado)));
        Assert.Empty(CamposConError(Un(nuevaFechaHora: null, estado: EstadoEvento.Aplazado)));
    }

    [Fact]
    public void No_puede_tener_dos_mercados_principales()
    {
        var error = Assert.Single(Validador.Validar(Un(mercados: [Principal(), UnMercado(UnaSeleccion("Sí", 1.50m)), Principal()])));

        Assert.Equal("Mercados", error.Campo);
        Assert.Equal("Un evento tiene un solo mercado principal.", error.Mensaje);
    }

    [Fact]
    public void Puede_tener_un_mercado_principal_o_ninguno()
    {
        Assert.Empty(CamposConError(Un(mercados: [Principal(), UnMercado(UnaSeleccion("Sí", 1.50m))])));
        Assert.Empty(CamposConError(Un(mercados: [UnMercado(UnaSeleccion("Sí", 1.50m))])));
        Assert.Empty(CamposConError(Un()));
    }

    [Fact]
    public void Fecha_nueva_indebida_y_dos_principales_se_informan_los_dos()
    {
        var evento = Un(nuevaFechaHora: Fecha.AddDays(7), estado: EstadoEvento.Programado, mercados: [Principal(), Principal()]);

        Assert.Equal(["NuevaFechaHora", "Mercados"], CamposConError(evento));
    }
}
