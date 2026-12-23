# Apuestas.RepositoriosPostgres

Los repositorios de apuestas sobre **PostgreSQL**, con Entity Framework Core: el catálogo,
su registro de cambios y los boletos. Implementa las interfaces de
[`Apuestas.RepositoriosApi`](../RepositoriosApi/README.md) y trae sus migraciones.

- Paquete NuGet: `Apuestas.RepositoriosPostgres`.
- Espacios de nombres: `Apuestas.Repositorios.Postgres` y
  `Apuestas.Repositorios.Postgres.Modelo`. El registro en el contenedor
  (`RegistroRepositoriosDeApuestas`) está en `Microsoft.Extensions.DependencyInjection`.
  Las migraciones están en otro, `Apuestas.RepositoriosPostgres.Migraciones`, que es el
  que les puso `dotnet ef`.

## Lo que no es

- **No es el dominio guardado tal cual.** Las tablas tienen sus propias clases
  (`EventoBd`, `BoletoBd`…) y unos mapeadores que pasan de unas al otro. El
  [dominio](../Dominio/README.md) no sabe que existe Entity Framework.
- **No se ve desde fuera.** El contexto, las entidades y los dos repositorios son
  `internal`. Lo único público son tres métodos de extensión.
- **No tiene reglas.** Guarda lo que le dan. La única decisión que toma es técnica: que un
  cambio y su apunte vayan en la misma transacción.
- **No decide cuándo se migra.** Ofrece `MigrarBaseDeDatosDeApuestas`; llamarlo o no es
  cosa de quien arranca la aplicación.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"] --> Postgres["Apuestas.RepositoriosPostgres"]
    Pruebas["Apuestas.RepositoriosPostgres<br/>.Pruebas.Integracion"] --> Postgres
    Postgres --> Api["Apuestas.RepositoriosApi<br/>(lo que implementa)"]
    Postgres --> Dominio["Apuestas.Dominio"]
    Postgres --> EF["Microsoft.EntityFrameworkCore.Relational 10.0.16"]
    Postgres --> Npgsql["Npgsql.EntityFrameworkCore.PostgreSQL 10.0.4"]
    Postgres -.-> Design["Microsoft.EntityFrameworkCore.Design 10.0.16<br/>(solo para dotnet ef: PrivateAssets)"]
    Dominio -.-> Invariantes["Apuestas.Invariantes<br/>(CanalDeVenta)"]
    BD[("PostgreSQL<br/>esquema «apuestas»")]
    Postgres --> BD
```

Son las referencias del `.csproj`. `Apuestas.Servicios` **no** aparece: los servicios
dependen de las interfaces, y es el servidor quien pone esta implementación detrás.

La versión de `Microsoft.EntityFrameworkCore.Relational` está dicha a propósito: la
herramienta de migraciones compila contra ella, y quien use este componente tiene que
recibir la misma, no la mínima que pide el proveedor de PostgreSQL.

## Lo que ofrece

### Registro

```csharp
servicios.AgregarRepositoriosPostgresDeApuestas(cadenaDeConexion);
// …
await aplicacion.Services.MigrarBaseDeDatosDeApuestas();   // si se quiere migrar al arrancar
```

| Método | Qué hace |
|---|---|
| `AgregarRepositoriosPostgresDeApuestas(string cadenaDeConexion)` | Registra el `ContextoApuestas` y, con `TryAddScoped`, `IRepositorioCatalogo` → `RepositorioCatalogo` e `IRepositorioBoletos` → `RepositorioBoletos`. |
| `MigrarBaseDeDatosDeApuestas()` | Crea el esquema y las tablas, o las pone al día (`Database.MigrateAsync`). |
| `VaciarBaseDeDatosDeApuestas()` | **Borra todas las filas** de todas las tablas del modelo y pone los contadores a cero (`TRUNCATE … RESTART IDENTITY CASCADE`). No toca el esquema ni la tabla de migraciones. |

`VaciarBaseDeDatosDeApuestas` es para una base de datos de prueba, que tiene que empezar
siempre igual. El servidor solo lo llama si está compilado con los datos de prueba (ver
[`Apuestas.Servidor`](../Servidor/README.md#datos-de-prueba)).

### Esquema

Todo va en el esquema **`apuestas`** (`ContextoApuestas.Esquema`). En la misma base de
datos puede haber otros —el de jugadores—, cada uno con sus tablas y sus migraciones.

| Tabla | Entidad | Qué guarda |
|---|---|---|
| `tipos_evento` | `TipoEventoBd` | Los tipos de evento. |
| `grupos_mercados` | `GrupoBd` | Los grupos de mercados: clave y nombre. |
| `eventos` | `EventoBd` | Los eventos. |
| `mercados` | `MercadoBd` | Los mercados de cada evento. |
| `selecciones` | `SeleccionBd` | Las selecciones de cada mercado, con su cuota. |
| `cambios` | `CambioBd` | El registro de cambios. Su clave primaria es la **marca**. |
| `boletos` | `BoletoBd` | Los boletos formalizados. |
| `lineas_boleto` | `LineaBoletoBd` | Las líneas de cada boleto. |
| `migraciones` | — | Donde EF apunta qué migraciones ha aplicado. También en el esquema `apuestas`. |

Columnas, tal como salen de `ContextoApuestas` y de las migraciones:

| Tabla | Columnas |
|---|---|
| `tipos_evento` | `id`, `clave` (única), `nombre` (50) |
| `grupos_mercados` | `id`, `clave` (50, única), `nombre` (50) |
| `eventos` | `id`, `clave` (única), `nombre` (100), `fecha_hora` (con índice), `nueva_fecha_hora`, `tipo_id` → `tipos_evento`, `estado` (20) |
| `mercados` | `id`, `clave` (única), `evento_id` → `eventos`, `tipo` (50), `grupo` (50), `descripcion` (500), `estado` (20), `principal`, `orden` |
| `selecciones` | `id`, `clave` (única), `mercado_id` → `mercados`, `descripcion` (500), `cuota` y `cuota_inicial` (12,2), `tendencia` (10), `resultado` (10, admite nulo), `orden` |
| `cambios` | `marca` (clave primaria), `evento_clave`, `mercado_clave`, `seleccion_clave` (admite nulo), `tipo` (10). Índice por (`evento_clave`, `marca`) |
| `boletos` | `id`, `clave` (única), `jugador_id`, `tipo` (10), `importe` y `total_apostado` (12,2), `cuota_total` (18,2, admite nulo) y `ganancia_posible` (18,2), `formalizado_en`, `canal_de_venta` (20). Índice por (`jugador_id`, `formalizado_en`) |
| `lineas_boleto` | `id`, `boleto_id` → `boletos`, `seleccion_id`, `mercado_id` (con índice), `evento_id`, `descripcion` (1100), `evento` (100), `cuota_aceptada` (12,2), `orden` |

Cosas que no se ven en la tabla:

- **`id` y `clave` no son lo mismo.** `id` es un `bigint` que da la base de datos y no
  sale de este componente. `clave` es el `Guid` del dominio, con índice único. Las claves
  ajenas entre tablas del catálogo van por `id`.
- **Borrar un evento borra sus mercados y sus selecciones**, y borrar un boleto, sus
  líneas (`Cascade`). Un tipo con eventos no se puede borrar (`Restrict`).
- **Las líneas de boleto no tienen claves ajenas al catálogo.** `seleccion_id`,
  `mercado_id` y `evento_id` son los `Guid` del dominio, y `descripcion`, `evento` y
  `cuota_aceptada` son una copia de lo que había al formalizar. Tampoco las tiene
  `cambios`, ni `mercados.grupo`, que es la clave del grupo en texto.
- **`orden`** guarda la posición en que se dio de alta cada mercado, selección o línea, y
  al leer se ordena por él. El 1, la X y el 2 no se pueden barajar.

### Cómo se guardan los enumerados

**Como texto**, con el nombre del valor (`HasConversion<string>()`), y con una longitud
máxima. Se leen en la tabla y no dependen del orden en que estén escritos en el código.

| Columna | Enumerado | Valores |
|---|---|---|
| `eventos.estado` | `EstadoEvento` | `Programado`, `EnJuego`, `Interrumpido`, `Finalizado`, `Aplazado`, `Cancelado` |
| `mercados.estado` | `EstadoMercado` | `Abierto`, `Suspendido`, `Cerrado`, `Anulado` |
| `selecciones.tendencia` | `Tendencia` | `Igual`, `Sube`, `Baja` |
| `selecciones.resultado` | `ResultadoSeleccion` | `Ganadora`, `Perdedora`, `Anulada`, o nulo |
| `cambios.tipo` | `TipoCambio` | `Cuota`, `Mercado` |
| `boletos.tipo` | `TipoApuesta` | `Combinada`, `Simples` |
| `boletos.canal_de_venta` | `CanalDeVenta` (el de `Apuestas.Invariantes.Enumerados`) | `Mobile`, `Web`, `NO_INFORMADO` |

Consecuencia: **cambiar el nombre de un valor de un enumerado es cambiar los datos**. Las
filas que ya existen guardan el nombre viejo y dejarían de poder leerse.

### El canal de venta

`boletos.canal_de_venta` guarda el `CanalDeVenta` **interno**, con sus tres valores. El
enumerado del contrato HTTP (`Apuestas.Rest.Modelos.CanalDeVenta`, con solo `Mobile` y
`Web`) aquí no se conoce.

La columna la añade la migración `CanalDeVentaDelBoleto`: `character varying(20)`, no
admite nulo, y con `NO_INFORMADO` como valor por defecto para las filas que ya existían,
que no saben por dónde se vendieron. El valor más largo, `NO_INFORMADO`, tiene doce
caracteres: cabe en los veinte.

### Migraciones

Están en `src/Apuestas.RepositoriosPostgres/Migraciones/`:

| Migración | Qué hace |
|---|---|
| `20261221131431_Inicial` | Crea el esquema `apuestas` y las ocho tablas. |
| `20261222161517_CanalDeVentaDelBoleto` | Añade `canal_de_venta` a `boletos`. |
| `ContextoApuestasModelSnapshot.cs` | No es una migración: es la foto del modelo con la que EF calcula la siguiente. |

**Crear una.** Después de cambiar `Entidades.cs` o `ContextoApuestas.cs`, desde
`proyecto/backend`:

```bash
dotnet tool restore        # una vez: instala dotnet-ef, la versión de dotnet-tools.json
dotnet ef migrations add <Nombre> --project Apuestas/RepositoriosPostgres/src/Apuestas.RepositoriosPostgres
```

No hace falta ninguna base de datos arrancada: `FabricaEnDiseno` le da a la herramienta un
contexto que no se conecta a nada. Crea dos ficheros en `Migraciones/` y cambia el
*snapshot*. Los tres van al repositorio.

> **⚠️ Abre la migración y léela antes de darla por buena.** Cuando se añade una columna
> que no admite nulo, EF no sabe qué poner en las filas que ya existen y se inventa un
> `defaultValue`. Para un texto propone `""`.
>
> En `CanalDeVentaDelBoleto` ese `""` habría sido un desastre silencioso: el canal se lee
> como enumerado, y un texto vacío habría hecho fallar la lectura de **todos** los boletos
> antiguos. Se corrigió a mano a `"NO_INFORMADO"`. En el entorno del curso la base de
> datos se crea vacía en cada arranque y el fallo no se habría visto; en una con boletos,
> sí.

**Aplicarlas.** No hay que hacer nada a mano: las aplica `MigrarBaseDeDatosDeApuestas`,
que el servidor llama al arrancar si `BaseDeDatos:MigrarAlArrancar` es `true`. Las pruebas
de integración las aplican también, sobre una base de datos nueva.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `RegistroRepositorios.cs` | Los tres métodos públicos, y `Opciones`, que configura Npgsql y la tabla de migraciones. |
| `RepositorioCatalogo.cs` | `IRepositorioCatalogo`. |
| `RepositorioBoletos.cs` | `IRepositorioBoletos`. |
| `Modelo/ContextoApuestas.cs` | El `DbContext`: tablas, índices, longitudes, conversiones. |
| `Modelo/Entidades.cs` | Las filas: `TipoEventoBd`, `GrupoBd`, `EventoBd`, `MercadoBd`, `SeleccionBd`, `CambioBd`, `BoletoBd`, `LineaBoletoBd`. |
| `Modelo/Mapeadores.cs` | `ADominio` y `AFila`. Funciones puras. |
| `Modelo/Nombres.cs` | `ConGuiones`: `FechaHora` → `fecha_hora`. |
| `FabricaEnDiseno.cs` | Solo para `dotnet ef`. |
| `Migraciones/` | Generado. Solo se toca para corregir un `defaultValue`. |

**Las filas no son el dominio.** Así el dominio no depende de Entity Framework, y la base
de datos puede guardar lo que no es del dominio: el id numérico de cada tabla y el orden
en que se enseñan las cosas. Del dominio se sale con `AFila` y se vuelve con los
`Reconstruir` de cada clase.

**Nombres en minúsculas con guiones bajos.** Es lo natural en PostgreSQL: con mayúsculas
habría que entrecomillarlos en cada consulta. Las tablas se nombran a mano (`ToTable`) y
las columnas las pasa `Nombres.ConGuiones` todas de una vez, al final de
`OnModelCreating`.

**El evento entero se lee en varias consultas** (`AsSplitQuery`), una por nivel. En una
sola, con cientos de mercados, el evento se repetiría en cada fila.

**La lista solo trae el mercado principal** (`Include(e => e.Mercados.Where(m => m.Principal))`).

**Se ordena por id además de por fecha.** Dos partidos a la misma hora salen siempre en el
mismo orden, y la paginación no baila. En los boletos, igual: por `formalizado_en` y luego
por `id`, los dos descendentes.

**El cambio y su apunte, en una transacción.** `GuardarYApuntar` abre la transacción, hace
el `ExecuteUpdateAsync` de la cuota o del estado, añade el `CambioBd` y confirma. Una
marca que anuncia un cambio que no está guardado, o un cambio sin marca, dejaría a quien
mira el evento con datos viejos para siempre.

**La marca la da la base de datos.** Es la clave primaria de `cambios`, una columna de
identidad: solo crece. `MarcaActual` es su máximo, o `0` si la tabla está vacía.

**Se lee sin seguimiento** (`AsNoTracking`). Lo que se devuelve es dominio reconstruido,
no entidades que EF tenga que vigilar.

**La tabla de migraciones va en el esquema de apuestas** (`MigrationsHistoryTable("migraciones", …)`),
no en `public`: cada esquema lleva la cuenta de las suyas.

**Al vaciar, los nombres de las tablas salen del modelo**, no de fuera: no hay nada que
escapar en el `TRUNCATE`.

## Pruebas

Tiene **pruebas de integración**, y solo de integración:
`tests/Apuestas.RepositoriosPostgres.Pruebas.Integracion`. Van contra un PostgreSQL de
verdad, a través de las interfaces.

| Clase | Casos | Qué comprueba |
|---|---|---|
| `PruebasRepositorioCatalogo` | 11 | Guardar y recuperar un evento entero y en orden; buscar por tipo, estado y fechas; paginar; los tipos con eventos; el cambio de cuota y el de mercado con su apunte y su marca; encontrar el evento de un mercado y los de unas selecciones. |
| `PruebasRepositorioBoletos` | 7 | Guardar y recuperar un boleto con sus líneas; el canal de venta con sus tres valores, uno a uno; solo los boletos del jugador y el último el primero; las selecciones ya apostadas. |

`BaseDeDatosDePruebas` crea una base de datos nueva (`integracion_` y un `Guid`) para cada
clase de pruebas, le aplica **las migraciones de verdad** —así también se prueban— y la
borra al acabar. Cada operación va en su propio ámbito, como una petición: lo que se lee
después de guardar se lee de la base de datos, no de lo que EF tuviera en memoria.

Sobre el canal: se prueba con los tres valores porque `NO_INFORMADO`, el más largo, es el
que diría si la columna se queda corta, y `Mobile`, que es el valor por defecto del
enumerado, solo se distingue de un olvido junto a los otros dos.

**Etiquetas** (`Etiquetas.cs`, a nivel de ensamblado): `Apuestas.RepositoriosPostgres`,
`Apuestas.RepositoriosApi`, `Apuestas.Dominio` y `Apuestas.Invariantes`.

### En Docker

Levanta un PostgreSQL, pasa las pruebas y lo tira. Desde `proyecto/`:

```bash
backend/fases/probar-integracion.sh --tag=@Apuestas.RepositoriosPostgres
```

Sin `--tag` pasa todas las de integración del backend, también las de jugadores.

### En la máquina

Hace falta un PostgreSQL al que se pueda entrar con un usuario que pueda crear bases de
datos. Por defecto, el del `compose.yaml` del proyecto: `localhost:5432`, usuario y
contraseña `apuestas`. Otro se indica en `CADENA_BBDD_PRUEBAS`, **sin `Database`**.

Desde la carpeta del componente:

```bash
dotnet test tests/Apuestas.RepositoriosPostgres.Pruebas.Integracion

# Otro servidor
CADENA_BBDD_PRUEBAS="Host=otro;Port=5432;Username=…;Password=…" \
  dotnet test tests/Apuestas.RepositoriosPostgres.Pruebas.Integracion
```

Hay que señalar el proyecto: `Apuestas.RepositoriosPostgres.slnx` solo lleva el de `src/`,
así que un `dotnet test` a secas en esta carpeta no encuentra ninguna prueba. Tampoco
están en `ApuestasDeportivas.slnx`.

La cobertura se mide (`Directory.Build.props`), pero **no se le exige umbral**: el 90 %
es solo para las unitarias. El informe queda en
`artifacts/cobertura/Apuestas.RepositoriosPostgres.Pruebas.Integracion/informe/index.html`.
Cuenta también las migraciones, que son código generado.

### Además

Las pruebas de sistema del servidor llevan `@Apuestas.RepositoriosPostgres` en sus dos
características: `backend/fases/probar-sistema.sh --tag=@Apuestas.RepositoriosPostgres`.

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.RepositoriosPostgres.slnx
```

**Referencias en local y en CI.** `Apuestas.RepositoriosApi` y `Apuestas.Dominio` están
dos veces en el `.csproj`: como `ProjectReference`, si `UsarFuentesLocales` es `true` y
el fuente está al lado, y como `PackageReference` con versión exacta (`[0.1.0-desa.1]`)
en otro caso. `Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI`
valga `true`. Para probar como el CI:
`dotnet test tests/Apuestas.RepositoriosPostgres.Pruebas.Integracion -p:UsarFuentesLocales=false`,
con el registro NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

Una migración nueva es un cambio que hay que anotar: quien actualice el paquete se
encuentra con que su base de datos cambia.

## Lo que todavía no hay

- **Pruebas unitarias.** `Mapeadores` y `Nombres` son funciones puras y no tienen ninguna.
  `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y ningún proyecto
  `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente no pasarían tal
  como está.
- **El proyecto de pruebas no está en ninguna solución**: ni en la del componente ni en
  `ApuestasDeportivas.slnx`. El IDE no lo abre con los demás, y el `dotnet restore` del
  pipeline (que restaura la solución del componente) no lo restaura.
- **Las migraciones tienen otro espacio de nombres**
  (`Apuestas.RepositoriosPostgres.Migraciones`) que el resto del componente
  (`Apuestas.Repositorios.Postgres`). Funciona, pero es una incoherencia.
- **Un comentario fuera de sitio.** En `RegistroRepositorios.cs`, la frase «La tabla donde
  EF apunta qué migraciones ha aplicado…» está encima de `VaciarBaseDeDatosDeApuestas` y
  habla de `Opciones`, que está más abajo.
- **Ninguna prueba de la migración sobre datos que ya existen.** Las de integración
  migran una base de datos vacía: que los boletos anteriores a `CanalDeVentaDelBoleto`
  se leen como `NO_INFORMADO` está razonado en un comentario, no comprobado.
- **Ninguna prueba de integración de `VaciarBaseDeDatosDeApuestas`**, ni de `Grupos()`.
  Los dos se ejercitan solo de rebote, al arrancar el servidor para las pruebas de
  sistema.
- **Aplicar las migraciones aparte.** No hay guion ni fase para migrar una base de datos
  sin arrancar el servidor, que es lo que se suele querer en producción.
- **Borrar o modificar.** Ni eventos ni boletos: los repositorios solo dan de alta, leen
  y cambian cuotas y estados.
