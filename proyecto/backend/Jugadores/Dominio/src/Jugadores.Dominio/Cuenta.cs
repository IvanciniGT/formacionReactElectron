using Comun.Validacion;
using Jugadores.Dominio.Excepciones;
using Jugadores.Invariantes.Anotaciones;

namespace Jugadores.Dominio;

// Parte del agregado Jugador: solo cambia a través de él, que es quien sabe si el
// jugador puede mover dinero.
public sealed class Cuenta
{
    private readonly List<Movimiento> movimientos;

    internal Cuenta()
    {
        movimientos = [];
    }

    private Cuenta(decimal saldo, IEnumerable<Movimiento> movimientos)
    {
        Saldo = saldo;
        this.movimientos = [.. movimientos];
    }

    // Una cuenta que ya existe, tal como está guardada. No valida.
    public static Cuenta Reconstruir(decimal saldo, IEnumerable<Movimiento> movimientos) => new(saldo, movimientos);

    // La lógica de Retirar ya impide un saldo negativo; la anotación lo deja dicho para
    // quien reconstruya una cuenta desde fuera (la persistencia, por ejemplo).
    [Saldo] public decimal Saldo { get; private set; }

    public IReadOnlyList<Movimiento> Movimientos => movimientos.AsReadOnly();

    internal void Depositar(decimal importe, TimeProvider reloj, IValidador validador) =>
        Abonar(TipoMovimiento.Deposito, importe, reloj, validador);

    internal void Retirar(decimal importe, TimeProvider reloj, IValidador validador) =>
        Cargar(TipoMovimiento.Retirada, importe, reloj, validador);

    // Apostar saca dinero como una retirada, pero queda apuntado como lo que es.
    internal void Apostar(decimal importe, TimeProvider reloj, IValidador validador) =>
        Cargar(TipoMovimiento.Apuesta, importe, reloj, validador);

    internal void DevolverApuesta(decimal importe, TimeProvider reloj, IValidador validador) =>
        Abonar(TipoMovimiento.DevolucionApuesta, importe, reloj, validador);

    private void Abonar(TipoMovimiento tipo, decimal importe, TimeProvider reloj, IValidador validador)
    {
        var movimiento = Movimiento.Registrar(tipo, importe, reloj, validador);
        Saldo += importe;
        movimientos.Add(movimiento);
    }

    private void Cargar(TipoMovimiento tipo, decimal importe, TimeProvider reloj, IValidador validador)
    {
        // Primero el importe: si no es válido da igual el saldo, y el mensaje dice lo que está mal.
        var movimiento = Movimiento.Registrar(tipo, importe, reloj, validador);
        if (importe > Saldo)
            throw new SaldoInsuficienteException(Saldo, importe);

        Saldo -= importe;
        movimientos.Add(movimiento);
    }
}
