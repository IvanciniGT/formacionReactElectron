using Jugadores.Dominio;
using Jugadores.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;

namespace Jugadores.Repositorios.Postgres;

internal sealed class RepositorioJugadores(ContextoJugadores contexto) : IRepositorioJugadores
{
    public async Task<Jugador?> Obtener(Guid jugadorId, CancellationToken cancelacion = default)
    {
        var fila = await Enteros().AsNoTracking().FirstOrDefaultAsync(j => j.Clave == jugadorId, cancelacion);
        return fila is null ? null : ADominio(fila);
    }

    public async Task<Jugador?> BuscarPorEmail(string email, CancellationToken cancelacion = default)
    {
        var fila = await Enteros().AsNoTracking().FirstOrDefaultAsync(j => j.Email == email, cancelacion);
        return fila is null ? null : ADominio(fila);
    }

    public async Task Guardar(Jugador jugador, CancellationToken cancelacion = default)
    {
        var fila = await Enteros().FirstOrDefaultAsync(j => j.Clave == jugador.Id, cancelacion);
        if (fila is null)
        {
            fila = new JugadorBd
            {
                Clave = jugador.Id,
                Nombre = jugador.Nombre,
                Apellidos = jugador.Apellidos,
                Email = jugador.Email,
                DocumentoIdentidad = jugador.DocumentoIdentidad,
                FechaNacimiento = jugador.FechaNacimiento,
            };
            contexto.Jugadores.Add(fila);
        }

        // Lo que puede cambiar de un jugador ya registrado.
        fila.Email = jugador.Email;
        fila.Estado = jugador.Estado;
        fila.MotivoBloqueo = jugador.MotivoBloqueo;
        fila.Saldo = jugador.Cuenta.Saldo;

        foreach (var documento in jugador.Documentos)
        {
            var guardado = fila.Documentos.Find(d => d.Clave == documento.Id);
            if (guardado is null)
            {
                guardado = new DocumentoBd { Clave = documento.Id, Tipo = documento.Tipo, Referencia = documento.Referencia, SubidoEn = documento.SubidoEn };
                fila.Documentos.Add(guardado);
            }
            guardado.Estado = documento.Estado;
            guardado.MotivoRechazo = documento.MotivoRechazo;
        }

        // Los movimientos no se tocan: solo se añaden los que el agregado tiene de más.
        for (var orden = fila.Movimientos.Count; orden < jugador.Cuenta.Movimientos.Count; orden++)
        {
            var movimiento = jugador.Cuenta.Movimientos[orden];
            fila.Movimientos.Add(new MovimientoBd { Tipo = movimiento.Tipo, Importe = movimiento.Importe, Fecha = movimiento.Fecha, Orden = orden });
        }

        await contexto.SaveChangesAsync(cancelacion);
    }

    private IQueryable<JugadorBd> Enteros() => contexto.Jugadores
        .Include(j => j.Documentos)
        .Include(j => j.Movimientos)
        .AsSplitQuery();

    private static Jugador ADominio(JugadorBd fila) => Jugador.Reconstruir(
        fila.Clave, fila.Nombre, fila.Apellidos, fila.Email, fila.DocumentoIdentidad, fila.FechaNacimiento, fila.Estado, fila.MotivoBloqueo,
        fila.Documentos.OrderBy(d => d.Id).Select(d => Documento.Reconstruir(d.Clave, d.Tipo, d.Referencia, d.SubidoEn, d.Estado, d.MotivoRechazo)),
        Cuenta.Reconstruir(fila.Saldo, fila.Movimientos.OrderBy(m => m.Orden).Select(m => Movimiento.Reconstruir(m.Tipo, m.Importe, m.Fecha))));
}
