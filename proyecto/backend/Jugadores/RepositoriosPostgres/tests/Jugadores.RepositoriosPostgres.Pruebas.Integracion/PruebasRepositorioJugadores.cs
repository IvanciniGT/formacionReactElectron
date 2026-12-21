using Comun.Validacion;
using Jugadores.Dominio;
using Jugadores.Repositorios;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;

namespace Jugadores.RepositoriosPostgres.Pruebas.Integracion;

public sealed class PruebasRepositorioJugadores(BaseDeDatosDePruebas bd) : IClassFixture<BaseDeDatosDePruebas>
{
    private static readonly DateTimeOffset Ahora = new(2040, 3, 15, 12, 0, 0, TimeSpan.Zero);
    private static readonly FakeTimeProvider Reloj = new(Ahora);
    private static readonly IValidador Validador = new ServiceCollection()
        .AddSingleton<TimeProvider>(Reloj).AgregarValidacion().BuildServiceProvider().GetRequiredService<IValidador>();

    // Un correo distinto cada vez: las pruebas comparten base de datos y se buscan por él.
    private static Jugador UnJugador(string? email = null) =>
        Jugador.Registrar("Ana", "Pérez Gómez", email ?? $"ana-{Guid.NewGuid():N}@ejemplo.es", "12345678Z", new DateOnly(1990, 5, 1), Validador);

    private static Jugador UnJugadorActivo()
    {
        var jugador = UnJugador();
        var dni = jugador.SubirDocumento(TipoDocumento.Identidad, "documentos/dni.pdf", Reloj, Validador);
        jugador.ValidarDocumento(dni.Id);
        return jugador;
    }

    private Task Guardar(Jugador jugador) => bd.Con<IRepositorioJugadores>(r => r.Guardar(jugador));
    private Task<Jugador?> Leer(Guid id) => bd.Con<IRepositorioJugadores, Jugador?>(r => r.Obtener(id));

    [Fact]
    public async Task Un_jugador_recien_registrado_se_recupera_como_se_guardo()
    {
        var jugador = UnJugador("recien@ejemplo.es");

        await Guardar(jugador);
        var leido = await Leer(jugador.Id);

        Assert.NotNull(leido);
        Assert.Equal("Ana", leido.Nombre);
        Assert.Equal("Pérez Gómez", leido.Apellidos);
        Assert.Equal("recien@ejemplo.es", leido.Email);
        Assert.Equal("12345678Z", leido.DocumentoIdentidad);
        Assert.Equal(new DateOnly(1990, 5, 1), leido.FechaNacimiento);
        Assert.Equal(jugador.Estado, leido.Estado);
        Assert.Equal(0m, leido.Cuenta.Saldo);
        Assert.Empty(leido.Cuenta.Movimientos);
        Assert.Empty(leido.Documentos);
    }

    [Fact]
    public async Task Un_jugador_que_no_existe_no_se_encuentra()
    {
        Assert.Null(await Leer(Guid.NewGuid()));
        Assert.Null(await bd.Con<IRepositorioJugadores, Jugador?>(r => r.BuscarPorEmail("nadie@ejemplo.es")));
    }

    [Fact]
    public async Task A_un_jugador_se_le_encuentra_por_su_correo()
    {
        var jugador = UnJugador("buscado@ejemplo.es");
        await Guardar(jugador);
        await Guardar(UnJugador());

        var encontrado = await bd.Con<IRepositorioJugadores, Jugador?>(r => r.BuscarPorEmail("buscado@ejemplo.es"));

        Assert.Equal(jugador.Id, encontrado!.Id);
    }

    [Fact]
    public async Task El_documento_validado_y_el_estado_que_trae_se_guardan()
    {
        var jugador = UnJugadorActivo();

        await Guardar(jugador);
        var leido = (await Leer(jugador.Id))!;

        Assert.Equal(EstadoJugador.Activo, leido.Estado);
        var documento = Assert.Single(leido.Documentos);
        Assert.Equal(TipoDocumento.Identidad, documento.Tipo);
        Assert.Equal("documentos/dni.pdf", documento.Referencia);
        Assert.Equal(jugador.Documentos.Single().Estado, documento.Estado);
        Assert.Equal(Ahora, documento.SubidoEn);
    }

    [Fact]
    public async Task El_saldo_y_los_movimientos_se_guardan_y_cada_guardado_anade_solo_los_nuevos()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(100m, Reloj, Validador);
        await Guardar(jugador);

        // Como en una petición de verdad: se lee, se cambia y se vuelve a guardar.
        var leido = (await Leer(jugador.Id))!;
        leido.Apostar(30.50m, Reloj, Validador);
        await Guardar(leido);
        await Guardar(leido);

        var final = (await Leer(jugador.Id))!;
        Assert.Equal(69.50m, final.Cuenta.Saldo);
        Assert.Equal([TipoMovimiento.Deposito, TipoMovimiento.Apuesta], final.Cuenta.Movimientos.Select(m => m.Tipo));
        Assert.Equal([100m, 30.50m], final.Cuenta.Movimientos.Select(m => m.Importe));
    }

    [Fact]
    public async Task Un_bloqueo_se_guarda_con_su_motivo()
    {
        var jugador = UnJugadorActivo();
        await Guardar(jugador);

        var leido = (await Leer(jugador.Id))!;
        leido.Bloquear("Actividad sospechosa", Validador);
        await Guardar(leido);

        var final = (await Leer(jugador.Id))!;
        Assert.Equal(EstadoJugador.Bloqueado, final.Estado);
        Assert.Equal("Actividad sospechosa", final.MotivoBloqueo);
    }
}
