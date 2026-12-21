using System.Collections.Concurrent;

namespace Apuestas.Rest.TiempoReal;

// Quién está mirando qué: por cada conexión, los eventos a los que está suscrita y, de
// cada uno, los mercados que tiene en pantalla (null: todos). En memoria y de este
// proceso: con varias réplicas del servidor, haría falta un sitio común.
internal sealed class RegistroDeSuscripciones
{
    public const int MaximoPorConexion = 50;

    private readonly ConcurrentDictionary<string, ConcurrentDictionary<Guid, IReadOnlySet<Guid>?>> porConexion = new();

    // false si la conexión ya tiene el máximo. Suscribirse otra vez al mismo evento
    // sustituye la suscripción anterior, y no cuenta dos veces.
    public bool Suscribir(string conexion, Guid eventoId, IReadOnlySet<Guid>? mercados)
    {
        var suyas = porConexion.GetOrAdd(conexion, _ => new());
        if (!suyas.ContainsKey(eventoId) && suyas.Count >= MaximoPorConexion) return false;
        suyas[eventoId] = mercados;
        return true;
    }

    public void Cancelar(string conexion, Guid eventoId)
    {
        if (porConexion.TryGetValue(conexion, out var suyas)) suyas.TryRemove(eventoId, out _);
    }

    public void Olvidar(string conexion) => porConexion.TryRemove(conexion, out _);

    public IEnumerable<(string Conexion, IReadOnlySet<Guid>? Mercados)> De(Guid eventoId)
    {
        foreach (var (conexion, suyas) in porConexion)
        {
            if (suyas.TryGetValue(eventoId, out var mercados)) yield return (conexion, mercados);
        }
    }
}
