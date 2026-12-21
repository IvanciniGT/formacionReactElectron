using Apuestas.Invariantes.Anotaciones;

namespace Apuestas.Dominio;

// Una pestaña de la pantalla de un evento: «Principales», «Goles»… Los mercados dicen a
// cuál pertenecen por su clave.
public sealed class GrupoMercados
{
    [ClaveGrupo] public string Clave { get; }
    [NombreGrupo] public string Nombre { get; }

    private GrupoMercados(string clave, string nombre)
    {
        Clave = clave;
        Nombre = nombre;
    }

    public static GrupoMercados Reconstruir(string clave, string nombre) => new(clave, nombre);
}
