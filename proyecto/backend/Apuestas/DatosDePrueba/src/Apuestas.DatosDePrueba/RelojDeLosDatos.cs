namespace Apuestas.DatosDePrueba;

// Un reloj que arranca en la hora de los datos y avanza como el de verdad. Con el reloj del
// sistema, los partidos de los datos (de 2030) quedarían fuera de cualquier lista, que por
// defecto enseña el último mes y el próximo.
internal sealed class RelojDeLosDatos : TimeProvider
{
    private readonly TimeSpan desfase = Datos.Hora - System.GetUtcNow();

    public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + desfase;
}
