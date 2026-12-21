namespace Apuestas.DatosDePrueba;

// Lo fijo de los datos de prueba, para quien tenga que referirse a ello.
public static class Datos
{
    // La hora a la que «ocurren» los datos del catálogo: hay un partido en juego, otro que
    // empieza en una hora, otro mañana y otro que acabó ayer. Es la misma del TCK del frontal.
    public static readonly DateTimeOffset Hora = new(2030, 5, 11, 18, 0, 0, TimeSpan.Zero);

    // El jugador de prueba. Su id es fijo para que la autenticación de prueba pueda decir
    // «siempre este» sin preguntarle a nadie.
    public static readonly Guid JugadorId = new("7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11");

    public const decimal SaldoDelJugador = 500m;
}
