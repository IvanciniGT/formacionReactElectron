using Comun.Validacion;
using Jugadores.Dominio.Excepciones;
using static Jugadores.Dominio.Pruebas.Entorno;

namespace Jugadores.Dominio.Pruebas;

// Lo que le pasa a la cuenta cuando el jugador formaliza un boleto, y cuando el boleto no
// llega a formalizarse después de cobrado.
public class PruebasApuestas
{
    [Fact]
    public void Apostar_resta_del_saldo_y_queda_apuntado_como_apuesta()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(100m, Reloj, Validador);

        jugador.Apostar(12.50m, Reloj, Validador);

        Assert.Equal(87.50m, jugador.Cuenta.Saldo);
        var movimiento = jugador.Cuenta.Movimientos[^1];
        Assert.Equal(TipoMovimiento.Apuesta, movimiento.Tipo);
        Assert.Equal(12.50m, movimiento.Importe);
        Assert.Equal(Ahora, movimiento.Fecha);
    }

    [Fact]
    public void Se_puede_apostar_todo_el_saldo()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(20m, Reloj, Validador);

        jugador.Apostar(20m, Reloj, Validador);

        Assert.Equal(0m, jugador.Cuenta.Saldo);
    }

    [Fact]
    public void No_se_puede_apostar_mas_de_lo_que_hay_y_la_cuenta_se_queda_como_estaba()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(20m, Reloj, Validador);

        var error = Assert.Throws<SaldoInsuficienteException>(() => jugador.Apostar(20.01m, Reloj, Validador));

        Assert.Equal(20m, error.Saldo);
        Assert.Equal(20.01m, error.Importe);
        Assert.Equal(20m, jugador.Cuenta.Saldo);
        Assert.Single(jugador.Cuenta.Movimientos);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void No_se_puede_apostar_un_importe_que_no_sea_positivo(int importe)
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(20m, Reloj, Validador);

        Assert.Throws<ObjetoInvalidoException>(() => jugador.Apostar(importe, Reloj, Validador));

        Assert.Equal(20m, jugador.Cuenta.Saldo);
    }

    [Fact]
    public void Un_jugador_sin_verificar_no_puede_apostar()
    {
        Assert.Throws<TransicionNoPermitidaException>(() => UnJugador().Apostar(5m, Reloj, Validador));
    }

    [Fact]
    public void Un_jugador_bloqueado_no_puede_apostar()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(20m, Reloj, Validador);
        jugador.Bloquear("Actividad sospechosa", Validador);

        Assert.Throws<TransicionNoPermitidaException>(() => jugador.Apostar(5m, Reloj, Validador));

        Assert.Equal(20m, jugador.Cuenta.Saldo);
    }

    [Fact]
    public void Devolver_una_apuesta_la_suma_al_saldo_y_queda_apuntada_como_devolucion()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(100m, Reloj, Validador);
        jugador.Apostar(30m, Reloj, Validador);

        jugador.DevolverApuesta(30m, Reloj, Validador);

        Assert.Equal(100m, jugador.Cuenta.Saldo);
        Assert.Equal(
            [TipoMovimiento.Deposito, TipoMovimiento.Apuesta, TipoMovimiento.DevolucionApuesta],
            jugador.Cuenta.Movimientos.Select(m => m.Tipo));
    }

    // El dinero es suyo: si lo bloquean entre el cobro y la devolución, se le devuelve igual.
    [Fact]
    public void A_un_jugador_bloqueado_tambien_se_le_devuelve_la_apuesta()
    {
        var jugador = UnJugadorActivo();
        jugador.Depositar(100m, Reloj, Validador);
        jugador.Apostar(30m, Reloj, Validador);
        jugador.Bloquear("Actividad sospechosa", Validador);

        jugador.DevolverApuesta(30m, Reloj, Validador);

        Assert.Equal(100m, jugador.Cuenta.Saldo);
    }
}
