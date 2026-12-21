using System.Text.RegularExpressions;

namespace Apuestas.Repositorios.Postgres.Modelo;

internal static partial class Nombres
{
    // FechaHora -> fecha_hora
    public static string ConGuiones(string nombre) => Mayuscula().Replace(nombre, "_$1").ToLowerInvariant();

    [GeneratedRegex("(?<!^)([A-Z])")]
    private static partial Regex Mayuscula();
}
