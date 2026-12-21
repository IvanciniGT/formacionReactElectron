using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;

namespace Apuestas.Dominio;

// «Partido de fútbol», «Partido de baloncesto»: para filtrar la lista de eventos.
public sealed class TipoEvento
{
    [Identificador] public Guid Id { get; }
    [NombreTipo] public string Nombre { get; }

    private TipoEvento(Guid id, string nombre)
    {
        Id = id;
        Nombre = nombre;
    }

    // Lo que ya existe (lo que da un repositorio, o unos datos de carga), con el id que
    // tenía. No valida: quien lo trae de fuera del sistema lo valida con IValidador.
    public static TipoEvento Reconstruir(Guid id, string nombre) => new(id, nombre);
}
