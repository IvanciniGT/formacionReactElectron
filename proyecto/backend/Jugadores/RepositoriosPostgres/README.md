# Jugadores.RepositoriosPostgres

El repositorio de **jugadores** sobre PostgreSQL, con Entity Framework Core: guarda y
recupera el jugador con sus documentos y su cuenta. Implementa `IRepositorioJugadores`, de
[`Jugadores.RepositoriosApi`](../RepositoriosApi/README.md), y trae consigo el esquema de
la base de datos y sus migraciones.

| | |
|---|---|
| Paquete NuGet | `Jugadores.RepositoriosPostgres` |
| Espacios de nombres | `Jugadores.Repositorios.Postgres` y `Jugadores.Repositorios.Postgres.Modelo`; las migraciones, en `Jugadores.RepositoriosPostgres.Migraciones`; el registro, en `Microsoft.Extensions.DependencyInjection` |
| Solución | `Jugadores.RepositoriosPostgres.slnx` (solo el proyecto de `src/`) |
| Proyecto | `src/Jugadores.RepositoriosPostgres/Jugadores.RepositoriosPostgres.csproj` (`net10.0`) |
| Pruebas | `tests/Jugadores.RepositoriosPostgres.Pruebas.Integracion` |

**Qué no es.** No tiene reglas de negocio: no decide si un jugador puede apostar ni valida
nada; guarda lo que el dominio le da. No expone Entity Framework: el contexto, las
entidades y el repositorio son `internal`, y lo único público son tres métodos de
registro. Y no levanta ninguna base de datos: necesita un PostgreSQL ya arrancado y una
cadena de conexión.

## Dónde encaja

```mermaid
flowchart LR
    Servidor["Apuestas.Servidor"] --> Postgres["Jugadores.RepositoriosPostgres"]
    Postgres --> RepositoriosApi["Jugadores.RepositoriosApi<br/>IRepositorioJugadores"]
    Postgres --> Dominio["Jugadores.Dominio"]
    Postgres --> EF["Microsoft.EntityFrameworkCore.Relational 10.0.16"]
    Postgres --> Npgsql["Npgsql.EntityFrameworkCore.PostgreSQL 10.0.4"]
    Postgres -. "solo para dotnet ef" .-> Design["Microsoft.EntityFrameworkCore.Design 10.0.16"]
    Postgres --> BD[("PostgreSQL<br/>esquema «jugadores»")]
    Servicios["Jugadores.Servicios"] -. "usa la interfaz" .-> RepositoriosApi
```

- **Depende de** `Jugadores.RepositoriosApi` (lo que implementa) y `Jugadores.Dominio`
  (lo que guarda). De fuera, EF Core y el proveedor de PostgreSQL.
  `Microsoft.EntityFrameworkCore.Design` va con `PrivateAssets=all`: hace falta para
  generar migraciones y no viaja con el paquete.
- **Depende de él** `Apuestas.Servidor`, y nadie más: es quien elige esta implementación y
  le da la cadena de conexión. `Jugadores.Servicios` y `Apuestas.DatosDePrueba` usan la
  interfaz.

## Lo que ofrece

### El registro

Los tres métodos están en la clase `RegistroRepositoriosDeJugadores`:

| Método | Sobre | Qué hace |
|---|---|---|
| `AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion)` | `IServiceCollection` | Registra el `DbContext` y `IRepositorioJugadores` (`TryAddScoped`) |
| `MigrarBaseDeDatosDeJugadores()` | `IServiceProvider` | Crea el esquema y las tablas, o las pone al día (`Database.MigrateAsync`) |
| `VaciarBaseDeDatosDeJugadores()` | `IServiceProvider` | Deja las tablas vacías y los contadores a cero, sin tocar el esquema ni el historial de migraciones |

Así los usa `Apuestas.Servidor/Program.cs`:

```csharp
servicios.AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion);

// Con BaseDeDatos:MigrarAlArrancar a true:
await aplicacion.Services.MigrarBaseDeDatosDeJugadores();

// Solo en un servidor compilado con -p:ConDatosDePrueba=true, y con DatosDePrueba:Reiniciar a true:
await aplicacion.Services.VaciarBaseDeDatosDeJugadores();
```

La cadena de conexión es la de `ConnectionStrings:Apuestas`: jugadores y apuestas
comparten base de datos, cada uno en su esquema (`jugadores` y `apuestas`).

`VaciarBaseDeDatosDeJugadores` ejecuta un `TRUNCATE TABLE … RESTART IDENTITY CASCADE` sobre
todas las tablas del modelo. Es para una base de datos de prueba, que tiene que empezar
siempre igual. **Borra todos los jugadores**: en el servidor solo existe la llamada si se
compiló con los datos de prueba.

### El esquema

Todo va en el esquema **`jugadores`**. Tres tablas, más la del historial de migraciones.

```mermaid
erDiagram
    jugadores ||--o{ documentos : "jugador_id"
    jugadores ||--o{ movimientos : "jugador_id"
    jugadores {
        bigint id PK
        uuid clave UK
        varchar_50 nombre
        varchar_100 apellidos
        varchar_254 email
        varchar_20 documento_identidad
        date fecha_nacimiento
        varchar_30 estado
        varchar_500 motivo_bloqueo "nulo"
        numeric_14_2 saldo
        xid xmin "version de la fila"
    }
    documentos {
        bigint id PK
        uuid clave UK
        bigint jugador_id FK
        varchar_20 tipo
        varchar_500 referencia
        timestamptz subido_en
        varchar_20 estado
        varchar_500 motivo_rechazo "nulo"
    }
    movimientos {
        bigint id PK
        bigint jugador_id FK
        varchar_30 tipo
        numeric_14_2 importe
        timestamptz fecha
        integer orden
    }
```

| Tabla | Guarda | Índices |
|---|---|---|
| `jugadores.jugadores` | El jugador y el saldo de su cuenta | `IX_jugadores_clave`, único |
| `jugadores.documentos` | Los documentos que ha subido | `IX_documentos_clave`, único; `IX_documentos_jugador_id` |
| `jugadores.movimientos` | Los movimientos de la cuenta, en orden | `IX_movimientos_jugador_id_orden`, único |
| `jugadores.migraciones` | Qué migraciones se han aplicado (la lleva EF) | |

Las dos claves ajenas borran en cascada (`ON DELETE CASCADE`).

Los enumerados se guardan **como texto** (`HasConversion<string>()`), con el nombre que
tienen en C#:

| Columna | Valores |
|---|---|
| `jugadores.estado` | `PendienteVerificacion`, `Activo`, `Bloqueado` |
| `documentos.tipo` | `Identidad`, `Domicilio` |
| `documentos.estado` | `Pendiente`, `Validado`, `Rechazado` |
| `movimientos.tipo` | `Deposito`, `Retirada`, `Apuesta`, `DevolucionApuesta` |

### Migraciones

Hoy hay una: `20261221131438_Inicial`, que crea el esquema, las tres tablas y sus índices.

Para añadir otra después de cambiar el modelo, desde `proyecto/backend`:

```bash
dotnet tool restore
dotnet ef migrations add <Nombre> --project Jugadores/RepositoriosPostgres/src/Jugadores.RepositoriosPostgres
```

- `dotnet tool restore` instala `dotnet-ef` `10.0.16`, la versión que fija
  `backend/dotnet-tools.json`. Es la misma versión que la de EF en el `.csproj`.
- **No hace falta base de datos.** `dotnet ef` usa `FabricaEnDiseno`, que crea el contexto
  con la cadena `Host=diseno` y no se conecta a nada.
- Lo generado va a `Migraciones/` y **se commitea**: la migración, su `.Designer.cs` y
  `ContextoJugadoresModelSnapshot.cs`.
- Las migraciones se aplican solas al arrancar el servidor si `BaseDeDatos:MigrarAlArrancar`
  es `true` (en `proyecto/compose.yaml` lo es).

### Errores

No define excepciones propias ni códigos de problema. Un jugador que no existe es `null`.
Los fallos de la base de datos salen como los lanza EF Core o Npgsql; nadie los traduce
hoy.

## Cómo está hecho

| Fichero | Qué tiene |
|---|---|
| `RepositorioJugadores.cs` | La implementación, y el paso de filas a dominio (`ADominio`) |
| `Modelo/ContextoJugadores.cs` | El `DbContext`: esquema, tablas, longitudes, índices y nombres de columna |
| `Modelo/Entidades.cs` | Las filas: `JugadorBd`, `DocumentoBd`, `MovimientoBd` |
| `RegistroRepositorios.cs` | Los tres métodos de registro |
| `FabricaEnDiseno.cs` | El contexto para `dotnet ef` |
| `Migraciones/` | Las migraciones generadas |

Las decisiones:

- **Las filas no son el dominio.** `JugadorBd` y compañía son clases con propiedades
  públicas, que es lo que EF sabe manejar; `Jugador` no tiene constructor público ni
  propiedades que se puedan asignar. El repositorio pasa de unas a otro: al leer, con
  `Jugador.Reconstruir`, `Documento.Reconstruir`, `Cuenta.Reconstruir` y
  `Movimiento.Reconstruir`, que no validan porque lo guardado ya se validó al entrar.
- **Dos identificadores por fila.** `id` es un `bigint` que genera la base de datos y solo
  sirve dentro de ella, para las claves ajenas. `clave` es el `Guid` del dominio, con
  índice único: es por el que se busca.
- **La cuenta no tiene tabla.** Es una por jugador, así que su saldo es una columna de
  `jugadores` y sus movimientos cuelgan directamente del jugador.
- **Los movimientos solo se añaden.** `Guardar` no recorre los que ya había: añade los que
  el agregado tiene de más, a partir de cuántos hay guardados, cada uno con su `orden`. Un
  movimiento guardado no se vuelve a tocar, que es lo que pide la auditoría. El índice
  único `(jugador_id, orden)` impide que dos guardados a la vez escriban el mismo hueco.
- **De un jugador ya guardado solo se actualiza lo que puede cambiar**: `email`, `estado`,
  `motivo_bloqueo` y `saldo`. El nombre, los apellidos, el documento de identidad y la
  fecha de nacimiento se escriben al crear y no más. De un documento, `estado` y
  `motivo_rechazo`.
- **Leer es sin seguimiento** (`AsNoTracking`): `Obtener` y `BuscarPorEmail` devuelven un
  `Jugador` nuevo y EF no se queda con nada. `Guardar` vuelve a leer la fila, esta vez con
  seguimiento, y le aplica el estado del agregado.
- **Tres consultas en vez de una** (`AsSplitQuery`): el jugador, sus documentos y sus
  movimientos. En una sola, con dos `Include`, las filas serían el producto de documentos
  por movimientos.
- **`xmin` como versión de la fila.** `jugadores` declara una propiedad `Version` marcada
  con `IsRowVersion()`, que se corresponde con `xmin`: una columna que PostgreSQL ya lleva
  en cada fila y que cambia cada vez que la fila cambia. Si entre que `Guardar` lee la fila
  y la escribe otro la ha modificado, el guardado falla en vez de pisar el saldo. Hasta
  dónde llega esa protección, más abajo.
- **Nombres de columna en minúsculas con guiones bajos**, que es lo natural en PostgreSQL
  (`FechaNacimiento` → `fecha_nacimiento`). No se escribe columna a columna: un bucle al
  final de `OnModelCreating` los calcula con una expresión regular. `Version` queda fuera,
  porque es `xmin`.
- **El historial de migraciones va en el esquema del componente** (`jugadores.migraciones`)
  y no en `public.__EFMigrationsHistory`. Jugadores y apuestas comparten base de datos y
  cada uno lleva sus migraciones por separado.
- **La versión de EF se dice en el `.csproj`** (`Microsoft.EntityFrameworkCore.Relational`
  `10.0.16`), aunque ya la traería el proveedor: la herramienta de migraciones compila
  contra esa, y quien use el componente tiene que recibir la misma, no la mínima que pide
  Npgsql.
- **Las opciones se montan en un solo sitio**, `RegistroRepositoriosDeJugadores.Opciones`,
  que usan tanto el registro como `FabricaEnDiseno`: lo que ve `dotnet ef` es lo mismo que
  lo que se ejecuta.

## Pruebas

Tiene **pruebas de integración** y ninguna unitaria.

`tests/Jugadores.RepositoriosPostgres.Pruebas.Integracion` (xUnit), clase
`PruebasRepositorioJugadores`, seis pruebas contra un PostgreSQL de verdad:

| Prueba | Qué comprueba |
|---|---|
| `Un_jugador_recien_registrado_se_recupera_como_se_guardo` | Todos los campos van y vuelven |
| `Un_jugador_que_no_existe_no_se_encuentra` | `Obtener` y `BuscarPorEmail` devuelven `null` |
| `A_un_jugador_se_le_encuentra_por_su_correo` | `BuscarPorEmail`, habiendo más de un jugador |
| `El_documento_validado_y_el_estado_que_trae_se_guardan` | Documentos, y el paso a `Activo` |
| `El_saldo_y_los_movimientos_se_guardan_y_cada_guardado_anade_solo_los_nuevos` | Leer, cambiar y guardar dos veces no duplica movimientos |
| `Un_bloqueo_se_guarda_con_su_motivo` | `Bloqueado` y `MotivoBloqueo` |

Cómo están hechas (`BaseDeDatosDePruebas.cs`):

- **Una base de datos nueva por tanda**, `integracion_<guid>`, que se borra al acabar
  (`DROP DATABASE … WITH (FORCE)`). Ni pisa los datos de nadie ni depende de lo que dejara
  otra tanda.
- **Se crea con las migraciones de verdad** (`MigrarBaseDeDatosDeJugadores`), las mismas
  que se aplican al arrancar: también quedan probadas.
- **Un ámbito por operación**, como una petición: lo que se lee después de guardar se lee
  de la base de datos, no de lo que EF tuviera en memoria.
- **El servidor de PostgreSQL** se indica en `CADENA_BBDD_PRUEBAS`, sin `Database`. Por
  defecto, `Host=localhost;Port=5432;Username=apuestas;Password=apuestas`, que es el
  servicio `bbdd` de `proyecto/compose.yaml`.

### Etiquetas

`Etiquetas.cs` pone cuatro, a nivel de ensamblado: `Jugadores.RepositoriosPostgres`,
`Jugadores.RepositoriosApi`, `Jugadores.Dominio` y `Jugadores.Invariantes`. Un cambio en
cualquiera de esos cuatro componentes vuelve a pasar estas pruebas.

### Comandos

En Docker, desde la raíz del repositorio. Levanta un PostgreSQL para las pruebas y lo tira
al acabar:

```bash
proyecto/backend/fases/probar-integracion.sh --tag=@Jugadores.RepositoriosPostgres
```

En la máquina, con un PostgreSQL escuchando en `localhost:5432`:

```bash
# Desde proyecto/: la base de datos del sistema
docker compose up --detach bbdd

# En esta carpeta. Hay que señalar el proyecto: la solución no incluye las pruebas.
dotnet test tests/Jugadores.RepositoriosPostgres.Pruebas.Integracion
```

`dotnet test` a secas en esta carpeta usa `Jugadores.RepositoriosPostgres.slnx`, que solo
tiene el proyecto de `src/`: compila y no pasa ninguna prueba.

También lo ejercitan las pruebas de sistema del servidor (`Boletos.feature` lleva
`@Jugadores.RepositoriosPostgres`), y con `probar-unitarias.sh` y esta etiqueta no se lanza
nada:

```bash
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.RepositoriosPostgres
```

### Cobertura

Se mide en cada `dotnet test` (`Directory.Build.props` y `Directory.Build.targets`), solo
sobre este componente. **No se le exige umbral**: el 90 % es para los proyectos que acaban
en `.Pruebas`, y este acaba en `.Pruebas.Integracion`. El informe queda en
`artifacts/cobertura/Jugadores.RepositoriosPostgres.Pruebas.Integracion/informe/index.html`.

## Trabajar con él

```bash
# En esta carpeta:
dotnet build
```

**Referencias locales frente a CI.** Las dos dependencias propias (`Jugadores.RepositoriosApi`
y `Jugadores.Dominio`) están declaradas dos veces en el `.csproj`: como `ProjectReference`,
si `UsarFuentesLocales` vale `true` y el proyecto existe en el disco, y como
`PackageReference` a la versión exacta `[0.1.0-desa.1]` en cualquier otro caso.
`Directory.Build.props` pone `UsarFuentesLocales=true` cuando no está definida la variable
`CI`. Para compilar como el CI:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab (origen `gitlab-apuestas` de
`nuget.config`). Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Cambiar el modelo** son siempre tres pasos: tocar `Entidades.cs` o `ContextoJugadores.cs`,
generar la migración (ver [Migraciones](#migraciones)) y commitear las dos cosas juntas.
Un cambio del modelo sin migración no falla al compilar: falla al arrancar contra una base
de datos que no lo tiene.

**Versión y CHANGELOG.** La versión la calcula `proyecto/fases/version.sh` desde el último tag
`vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md). Cada cambio se
anota allí en el mismo commit que lo introduce.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

## Lo que todavía no hay

- **La versión de la fila no viaja con el agregado.** El servicio lee el jugador
  (`Obtener`, sin seguimiento), lo cambia y llama a `Guardar`, que **vuelve a leer** la
  fila y toma el `xmin` de ese momento. La comprobación solo cubre el rato entre esa
  segunda lectura y la escritura. Dos cobros que lean el mismo saldo y guarden uno detrás
  de otro, sin solaparse dentro de `Guardar`, no chocan: el segundo escribe su saldo
  encima y, como ya hay tantos movimientos guardados como tiene su agregado, no añade el
  suyo. Esto sale de leer el código; no hay ninguna prueba que lo demuestre ni que lo
  descarte.
- **Nadie trata el fallo de concurrencia.** Cuando EF detecta el choque lanza
  `DbUpdateConcurrencyException`, y en el backend no hay ningún sitio que la capture ni
  que reintente: llega al cliente como un error del servidor.
- **El correo no es único.** No hay índice sobre `email`: ni la base de datos impide dos
  jugadores con el mismo correo, ni `BuscarPorEmail` tiene con qué buscar deprisa.
- **Pruebas unitarias.** No hay proyecto `tests/*.Pruebas`, y `.gitlab/pruebas.sh
  unitarias` falla cuando hay código en `src/` y ninguna unitaria: tal como está, el
  pipeline de GitLab del componente no pasaría esa etapa.
- **Pruebas de concurrencia, de `VaciarBaseDeDatosDeJugadores` y de un documento
  rechazado.** Las seis que hay no cubren ninguna de las tres.
- **El proyecto de pruebas no está en ninguna solución**: ni en
  `Jugadores.RepositoriosPostgres.slnx` ni en `backend/ApuestasDeportivas.slnx`. Las fases
  de Docker lo encuentran porque buscan por nombre de fichero, pero el IDE no lo enseña.
- **Sin migración de vuelta probada.** `Down` existe porque lo genera EF; nadie lo ejecuta.
- **Leer el saldo trae todo.** No hay consulta que evite cargar todos los documentos y
  todos los movimientos, que solo crecen.
