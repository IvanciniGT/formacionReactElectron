using System.Globalization;
using Apuestas.Dominio;
using Apuestas.Servicios;
using Microsoft.AspNetCore.Http;

namespace Apuestas.Rest;

// Los parámetros de la URL se leen a mano y no con el enlazado de ASP.NET: así, cuando uno
// no vale, la respuesta dice cuál y por qué, con el código del contrato.
internal static class Parametros
{
    public static int Entero(this IQueryCollection consulta, string nombre, int porDefecto, int minimo, int maximo)
    {
        if (!consulta.TryGetValue(nombre, out var texto)) return porDefecto;
        if (!int.TryParse(texto, NumberStyles.None, CultureInfo.InvariantCulture, out var valor) || valor < minimo || valor > maximo)
            throw new ParametroNoValidoException(nombre, $"{nombre} tiene que ser un entero entre {minimo} y {maximo}.");
        return valor;
    }

    public static DateTimeOffset? Fecha(this IQueryCollection consulta, string nombre)
    {
        if (!consulta.TryGetValue(nombre, out var texto)) return null;
        if (!DateTimeOffset.TryParse(texto, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var fecha))
            throw new ParametroNoValidoException(nombre, $"{nombre} no es una fecha válida.");
        return fecha;
    }

    public static Guid? Id(this IQueryCollection consulta, string nombre)
    {
        if (!consulta.TryGetValue(nombre, out var texto)) return null;
        if (!Guid.TryParse(texto, out var id) || id == Guid.Empty)
            throw new ParametroNoValidoException(nombre, $"{nombre} no es un id válido.");
        return id;
    }

    public static EstadoEvento? Estado(this IQueryCollection consulta, string nombre)
    {
        if (!consulta.TryGetValue(nombre, out var texto)) return null;
        // Como viaja: con la primera en minúscula, y solo los nombres, no sus números.
        var estado = Enum.GetValues<EstadoEvento>().Cast<EstadoEvento?>()
            .FirstOrDefault(e => string.Equals(char.ToLowerInvariant(e.ToString()![0]) + e.ToString()![1..], texto, StringComparison.Ordinal));
        return estado ?? throw new ParametroNoValidoException(nombre, $"{nombre} no es un estado de evento.");
    }

    // Una lista separada por comas (?mercados=a,b,c).
    public static IReadOnlyCollection<Guid>? Ids(this IQueryCollection consulta, string nombre, int maximo)
    {
        if (!consulta.TryGetValue(nombre, out var texto) || string.IsNullOrEmpty(texto)) return null;
        var partes = texto.ToString().Split(',');
        if (partes.Length > maximo)
            throw new ParametroNoValidoException(nombre, $"{nombre} admite hasta {maximo} ids.");
        var ids = new List<Guid>();
        foreach (var parte in partes)
        {
            if (!Guid.TryParse(parte, out var id))
                throw new ParametroNoValidoException(nombre, $"{nombre} tiene un id que no es válido.");
            ids.Add(id);
        }
        return ids;
    }
}
