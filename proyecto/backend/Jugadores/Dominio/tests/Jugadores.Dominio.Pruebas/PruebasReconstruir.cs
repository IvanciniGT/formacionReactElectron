using static Jugadores.Dominio.Pruebas.Entorno;

namespace Jugadores.Dominio.Pruebas;

// Reconstruir es lo que usa la persistencia: devuelve el jugador tal como estaba guardado,
// sin volver a pasar por las reglas del alta, y lo deja listo para seguir operando.
public class PruebasReconstruir
{
    private static readonly Guid Id = Guid.Parse("7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11");
    private static readonly Guid IdDocumento = Guid.Parse("11111111-2222-3333-4444-555555555555");
    private static readonly DateTimeOffset Antes = new(2039, 12, 1, 9, 30, 0, TimeSpan.Zero);

    private static Jugador Guardado(EstadoJugador estado = EstadoJugador.Activo, string? motivoBloqueo = null) => Jugador.Reconstruir(
        Id, "Ana", "Pérez Gómez", "ana@ejemplo.es", "12345678Z", new DateOnly(1990, 5, 1), estado, motivoBloqueo,
        [Documento.Reconstruir(IdDocumento, TipoDocumento.Identidad, "documentos/dni.pdf", Antes, EstadoDocumento.Validado, null)],
        Cuenta.Reconstruir(80m, [Movimiento.Reconstruir(TipoMovimiento.Deposito, 100m, Antes), Movimiento.Reconstruir(TipoMovimiento.Apuesta, 20m, Antes)]));

    [Fact]
    public void Un_jugador_reconstruido_trae_todo_lo_que_se_le_da()
    {
        var jugador = Guardado();

        Assert.Equal(Id, jugador.Id);
        Assert.Equal("Ana", jugador.Nombre);
        Assert.Equal("Pérez Gómez", jugador.Apellidos);
        Assert.Equal("ana@ejemplo.es", jugador.Email);
        Assert.Equal("12345678Z", jugador.DocumentoIdentidad);
        Assert.Equal(new DateOnly(1990, 5, 1), jugador.FechaNacimiento);
        Assert.Equal(EstadoJugador.Activo, jugador.Estado);
        Assert.Null(jugador.MotivoBloqueo);

        var documento = Assert.Single(jugador.Documentos);
        Assert.Equal(IdDocumento, documento.Id);
        Assert.Equal(TipoDocumento.Identidad, documento.Tipo);
        Assert.Equal("documentos/dni.pdf", documento.Referencia);
        Assert.Equal(Antes, documento.SubidoEn);
        Assert.Equal(EstadoDocumento.Validado, documento.Estado);
        Assert.Null(documento.MotivoRechazo);

        Assert.Equal(80m, jugador.Cuenta.Saldo);
        Assert.Equal([TipoMovimiento.Deposito, TipoMovimiento.Apuesta], jugador.Cuenta.Movimientos.Select(m => m.Tipo));
        Assert.Equal([100m, 20m], jugador.Cuenta.Movimientos.Select(m => m.Importe));
        Assert.All(jugador.Cuenta.Movimientos, m => Assert.Equal(Antes, m.Fecha));
    }

    [Fact]
    public void Un_jugador_reconstruido_sigue_operando_desde_donde_estaba()
    {
        var jugador = Guardado();

        jugador.Apostar(30m, Reloj, Validador);

        Assert.Equal(50m, jugador.Cuenta.Saldo);
        Assert.Equal(3, jugador.Cuenta.Movimientos.Count);
        Assert.Equal(Ahora, jugador.Cuenta.Movimientos[^1].Fecha);
    }

    [Fact]
    public void Un_jugador_reconstruido_bloqueado_conserva_el_motivo_y_al_desbloquearlo_vuelve_a_activo()
    {
        var jugador = Guardado(EstadoJugador.Bloqueado, "Actividad sospechosa");

        Assert.Equal("Actividad sospechosa", jugador.MotivoBloqueo);

        // Tiene la identidad validada entre lo reconstruido: le corresponde estar activo.
        jugador.Desbloquear();

        Assert.Equal(EstadoJugador.Activo, jugador.Estado);
        Assert.Null(jugador.MotivoBloqueo);
    }
}
