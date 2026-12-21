namespace Apuestas.Invariantes.Constantes;

public static class Formatos
{
    // La clave de un grupo de mercados va en una URL (?grupo=goles): minúsculas, dígitos y
    // guiones, empezando por letra.
    public const string ClaveGrupo = "^[a-z][a-z0-9-]*$";
}
