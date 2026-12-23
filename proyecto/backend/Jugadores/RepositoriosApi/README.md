# Jugadores.RepositoriosApi

Lo que los servicios de **jugadores** piden a la persistencia: una interfaz,
`IRepositorioJugadores`, sin ninguna base de datos concreta detrás.

| | |
|---|---|
| Paquete NuGet | `Jugadores.RepositoriosApi` |
| Espacio de nombres | `Jugadores.Repositorios` |
| Solución | `Jugadores.RepositoriosApi.slnx` |
| Proyecto | `src/Jugadores.RepositoriosApi/Jugadores.RepositoriosApi.csproj` (`net10.0`) |

**Qué no es.** No guarda nada: es un fichero con una interfaz de tres métodos. No hay
Entity Framework, ni SQL, ni tablas, ni cadena de conexión. Quien guarda de verdad es
[`Jugadores.RepositoriosPostgres`](../RepositoriosPostgres/README.md). Tampoco es un
acceso genérico a datos: no hay consultas a medida, ni paginación, ni filtros. Solo sabe
de un agregado, el jugador, y siempre entero.

## Dónde encaja

```mermaid
flowchart LR
    Servicios["Jugadores.Servicios<br/>(lo usa)"] --> RepositoriosApi["Jugadores.RepositoriosApi"]
    Postgres["Jugadores.RepositoriosPostgres<br/>(lo implementa)"] --> RepositoriosApi
    Datos["Apuestas.DatosDePrueba<br/>(carga el jugador de prueba)"] --> RepositoriosApi
    RepositoriosApi --> Dominio["Jugadores.Dominio"]
```

- **Depende de** `Jugadores.Dominio`, y solo de él: la interfaz habla de `Jugador`.
- **Dependen de él**, según los `.csproj`:
  - `Jugadores.Servicios`, que es para quien existe: lee y guarda a través de él.
  - `Jugadores.RepositoriosPostgres`, que lo implementa.
  - `Apuestas.DatosDePrueba`, que guarda el jugador de prueba directamente por el
    repositorio, sin pasar por el servicio.

La flecha importante es la que **no** hay: `Jugadores.Servicios` no depende de
`Jugadores.RepositoriosPostgres`. La lógica no sabe qué base de datos hay, y se puede
cambiar o sustituir por una en memoria para las pruebas sin tocar los servicios.

## Lo que ofrece

```csharp
namespace Jugadores.Repositorios;

public interface IRepositorioJugadores
{
    Task<Jugador?> Obtener(Guid jugadorId, CancellationToken cancelacion = default);
    Task<Jugador?> BuscarPorEmail(string email, CancellationToken cancelacion = default);
    Task Guardar(Jugador jugador, CancellationToken cancelacion = default);
}
```

| Método | Qué promete |
|---|---|
| `Obtener` | El jugador con ese id, con sus documentos y su cuenta. `null` si no existe |
| `BuscarPorEmail` | El jugador registrado con ese correo. `null` si no hay ninguno |
| `Guardar` | Lo crea si no estaba; si estaba, lo deja como está ahora |

Tres cosas que la interfaz promete y que cualquier implementación tiene que cumplir:

- **El agregado entero cada vez.** No hay un método para leer solo el saldo ni para
  guardar solo un documento. Se lee el jugador con todo y se guarda con todo.
- **No lanza si no encuentra.** Devuelve `null`. Que eso sea un error lo decide quien
  llama: `ServicioJugadores.Obtener` lo convierte en `JugadorNoEncontradoException`.
- **Los movimientos de la cuenta no se cambian nunca: solo se añaden los nuevos.** Es la
  regla del dominio (un movimiento se tiene que poder auditar) llevada a la persistencia.

### Errores

**No define ninguno.** No hay excepciones propias ni códigos de problema: un jugador que
no existe es `null`, y los fallos de la base de datos son los que lance la implementación.

## Cómo está hecho

Un fichero: `src/Jugadores.RepositoriosApi/IRepositorioJugadores.cs`.

Las decisiones:

- **Un repositorio por agregado, no por tabla.** `Documento`, `Cuenta` y `Movimiento` no
  tienen repositorio: solo cambian a través del `Jugador`, que es la raíz, así que solo se
  guardan con él.
- **`Guardar` y no `Crear` más `Actualizar`.** Quien llama no tiene que saber si el
  jugador ya estaba. El servicio hace lo mismo al registrar que al depositar: le pasa el
  agregado tal como ha quedado.
- **Habla en el idioma del dominio.** Recibe y devuelve `Jugador`, no filas ni entidades
  de Entity Framework. Para devolver un `Jugador` ya existente, la implementación usa
  `Jugador.Reconstruir`, que el dominio ofrece precisamente para los repositorios.
- **API e implementación en dos componentes.** Este es el puerto; el adaptador es otro
  paquete, con sus propias dependencias (EF Core, Npgsql) que así no llegan a los
  servicios.
- **Todo asíncrono y cancelable**: cada método acepta un `CancellationToken` opcional.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`. Una interfaz no se prueba; se
prueba quien la implementa.

Su etiqueta, `Jugadores.RepositoriosApi`, sí la llevan pruebas de otros componentes:

| Pruebas | Tipo | Dónde lleva la etiqueta |
|---|---|---|
| `Jugadores.RepositoriosPostgres.Pruebas.Integracion` | Integración, contra PostgreSQL | `Etiquetas.cs` de ese proyecto |
| `Boletos.feature`, del servidor | Sistema | `@Jugadores.RepositoriosApi` en el propio `.feature` |

Las de integración son, en la práctica, las pruebas del contrato de esta interfaz: llaman
a `Obtener`, `BuscarPorEmail` y `Guardar` a través de `IRepositorioJugadores`, no de la
clase concreta.

```bash
# Desde la raíz del repositorio. Un cambio aquí pide pasar las dos:
proyecto/backend/fases/probar-integracion.sh --tag=@Jugadores.RepositoriosApi
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.RepositoriosApi
```

Con `probar-unitarias.sh` y esta etiqueta no se lanza nada («nada que pasar»). En la
máquina, `dotnet test` en esta carpeta compila pero no pasa ninguna prueba: la solución
solo tiene el proyecto de `src/`.

## Trabajar con él

```bash
# En esta carpeta:
dotnet build
```

**Referencias locales frente a CI.** La dependencia de `Jugadores.Dominio` está declarada
dos veces en el `.csproj`: como `ProjectReference`, si `UsarFuentesLocales` vale `true` y
el proyecto existe en el disco, y como `PackageReference` a la versión exacta
`[0.1.0-desa.1]` en cualquier otro caso. `Directory.Build.props` pone
`UsarFuentesLocales=true` cuando no está definida la variable `CI`. Para compilar como el
CI:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab (origen `gitlab-apuestas` de
`nuget.config`). Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Un cambio aquí obliga a tocar la implementación.** Añadir un método a la interfaz deja
sin compilar `Jugadores.RepositoriosPostgres` hasta que lo implemente. Para ver que todo
sigue compilando:

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
```

**Versión y CHANGELOG.** La versión la calcula `proyecto/fases/version.sh` desde el último tag
`vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md). Añadir un
método a una interfaz que otros implementan es un cambio incompatible para ellos: va como
`**BREAKING**`.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

## Lo que todavía no hay

- **Nada para listar ni buscar jugadores** salvo por id y por correo: ni paginación, ni
  por estado, ni por documento de identidad.
- **Nada para leer solo una parte.** Consultar el saldo trae al jugador con todos sus
  documentos y todos sus movimientos, que solo crecen.
- **Ninguna forma de decir «guarda si no ha cambiado desde que lo leí».** `Guardar` no
  recibe versión, así que la interfaz no deja expresar el control de concurrencia entre la
  lectura y el guardado.
- **Sin transacción compartida.** No hay unidad de trabajo: cada `Guardar` es su propia
  transacción, y no se puede guardar un jugador y otra cosa a la vez.
- **Sin borrar.** No hay `Eliminar`.
- **Una implementación en memoria**, que es lo que permitiría probar
  `Jugadores.Servicios` sin base de datos.
- **Pruebas propias.** `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y
  ningún proyecto `tests/*.Pruebas`: tal como está, el pipeline de GitLab del componente
  no pasaría esa etapa.
