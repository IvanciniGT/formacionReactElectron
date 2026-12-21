namespace Apuestas.Dominio.Excepciones;

public sealed class TransicionNoPermitidaException(string mensaje) : InvalidOperationException(mensaje);
