using Apuestas.Dominio;
using Apuestas.Repositorios;
using Comun.Validacion;
using Microsoft.Extensions.DependencyInjection;

namespace Apuestas.RepositoriosPostgres.Pruebas.Integracion;

// Eventos de ejemplo. Cada prueba crea los suyos, con ids nuevos, para no cruzarse con las demás.
internal static class Datos
{
    public static readonly IValidador Validador =
        new ServiceCollection().AddSingleton(TimeProvider.System).AgregarValidacion().BuildServiceProvider().GetRequiredService<IValidador>();

    public static readonly DateTimeOffset Dia = new(2040, 3, 15, 20, 0, 0, TimeSpan.Zero);

    public static readonly GrupoMercados Principales = GrupoMercados.Reconstruir("principales", "Principales");
    public static readonly GrupoMercados Goles = GrupoMercados.Reconstruir("goles", "Goles");

    public static TipoEvento UnTipo(string nombre = "Partido de fútbol") => TipoEvento.Reconstruir(Guid.NewGuid(), nombre);

    public static Seleccion UnaSeleccion(string descripcion, decimal cuota) =>
        Seleccion.Reconstruir(Guid.NewGuid(), descripcion, cuota, cuota, Tendencia.Igual, null);

    public static Mercado Un1X2() => Mercado.Reconstruir(
        Guid.NewGuid(), "1X2", "principales", "Quién gana", EstadoMercado.Abierto, principal: true,
        [UnaSeleccion("1", 2.10m), UnaSeleccion("X", 3.40m), UnaSeleccion("2", 3.10m)]);

    public static Mercado UnMasMenos() => Mercado.Reconstruir(
        Guid.NewGuid(), "MAS_MENOS", "goles", "Más o menos de 2,5 goles", EstadoMercado.Abierto, principal: false,
        [UnaSeleccion("Más de 2,5", 1.85m), UnaSeleccion("Menos de 2,5", 1.95m)]);

    public static Evento UnEvento(TipoEvento tipo, string nombre = "Real Madrid - FC Barcelona", EstadoEvento estado = EstadoEvento.Programado, DateTimeOffset? fecha = null) =>
        Evento.Reconstruir(Guid.NewGuid(), nombre, fecha ?? Dia, null, tipo, estado, [Un1X2(), UnMasMenos()]);

    public static async Task<Evento> Guardar(this BaseDeDatosDePruebas bd, Evento evento)
    {
        // Dar de alta un grupo o un tipo dos veces es un error (y está bien que lo sea): aquí
        // se apunta lo que ya se ha dado de alta en cada base de datos para hacerlo solo una vez.
        await bd.Con<IRepositorioCatalogo>(async catalogo =>
        {
            if (YaGuardado.TryAdd((bd, "grupos"), true)) await catalogo.GuardarGrupos([Principales, Goles]);
            if (YaGuardado.TryAdd((bd, evento.Tipo.Id.ToString()), true)) await catalogo.GuardarTipos([evento.Tipo]);
            await catalogo.GuardarEvento(evento);
        });
        return evento;
    }

    private static readonly System.Collections.Concurrent.ConcurrentDictionary<(BaseDeDatosDePruebas, string), bool> YaGuardado = new();

    public static async Task GuardarTipo(this BaseDeDatosDePruebas bd, TipoEvento tipo)
    {
        if (YaGuardado.TryAdd((bd, tipo.Id.ToString()), true)) await bd.Con<IRepositorioCatalogo>(c => c.GuardarTipos([tipo]));
    }

    public static CriterioEventos Criterio(Guid? tipo = null, EstadoEvento? estado = null, DateTimeOffset? desde = null, DateTimeOffset? hasta = null, int saltar = 0, int tomar = 100) =>
        new(tipo, estado, desde ?? Dia.AddYears(-1), hasta ?? Dia.AddYears(1), saltar, tomar);
}
