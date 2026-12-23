# Apuestas.Dominio

Los modelos del dominio de apuestas deportivas y sus reglas: el catálogo (`Evento`,
`Mercado`, `Seleccion`, `TipoEvento`, `GrupoMercados`) y los boletos (`Boleto`,
`LineaBoleto`). Los jugadores son de otro dominio:
[`Jugadores.Dominio`](../../Jugadores/Dominio/README.md).

Sus campos se anotan con [`Apuestas.Invariantes`](../Invariantes/README.md) y con
[`Comun.Invariantes`](../../Comun/Invariantes/README.md), y se validan con `IValidador` de
[`Comun.Validacion`](../../Comun/Validacion/README.md). No depende de nada más: ni de la
base de datos ni de HTTP. Dónde encaja entre las demás capas, en el
[README del backend](../../README.md).

## Lo que hay

| Modelo | Qué es | Cómo cambia |
|---|---|---|
| `Evento` | Aquello sobre lo que se apuesta. Es la raíz: sus mercados y selecciones solo cambian a través de él | `CambiarCuota`, `SuspenderMercado`, `ReabrirMercado` |
| `Mercado` | Una pregunta sobre un evento («Quién gana»), con sus selecciones | Solo a través de su evento |
| `Seleccion` | Una respuesta posible («Gana el Madrid»), con lo que paga: cuota, cuota inicial, tendencia y resultado | Solo a través de su mercado |
| `TipoEvento` | «Partido de fútbol»: para filtrar la lista | No cambia |
| `GrupoMercados` | Una pestaña de la pantalla de un evento: «Principales», «Goles» | No cambia |
| `SeleccionElegida` | Lo que el jugador trae al formalizar: una selección con su mercado y su evento de ahora, y la cuota que él vio | Es un dato de entrada |
| `Boleto` | La apuesta de un jugador: unas líneas, un importe, la cuenta que sale de ellos y el canal por el que se vendió | Formalizado, no cambia |
| `LineaBoleto` | Una selección apostada. Es una foto de cuando se formalizó: guarda la cuota aceptada y cómo se llamaban las cosas | No cambia |

Los enumerados de estados están en `Estados.cs`: `EstadoEvento`, `EstadoMercado`,
`ResultadoSeleccion`, `Tendencia` y `TipoApuesta`. El del canal de venta, `CanalDeVenta`,
está en `Apuestas.Invariantes.Enumerados`.

Cada modelo se crea de dos maneras, y la diferencia importa:

- **`Reconstruir(…)`** rehace uno que ya existía (lo que hay guardado). No valida ni
  recalcula nada: lo guardado manda.
- **`Boleto.Formalizar(…)`** crea uno nuevo, y ahí están las reglas.

Las reglas de formalizar un boleto, cada una con su excepción (carpeta `Excepciones/`):

| Regla | Si no se cumple |
|---|---|
| Ninguna selección repetida | `SeleccionRepetidaException` |
| El evento y el mercado admiten apuestas | `MercadoNoAdmiteApuestasException` |
| La cuota que vio el jugador es la de ahora | `CuotaCambiadaException`, con la vigente |
| Nunca todas las selecciones de un mercado, contando lo ya apostado | `TodasLasSeleccionesException` |
| Lo que dicen las anotaciones: importe, al menos una línea, jugador… | `ObjetoInvalidoException`, de `Comun.Validacion` |

Combinada o simples no lo elige nadie: si cada selección es de un mercado distinto, es
una combinada y las cuotas se multiplican; con dos del mismo mercado, van como apuestas
sueltas. El dinero se redondea al céntimo.

Lo que todavía no hay: dar de alta eventos, cerrarlos o resolverlos (es cosa del
operador), y resolver los boletos cuando un mercado tiene resultado.

Versión 0.x mientras el dominio se define: con SemVer, una 0.x puede romper el
contrato sin pasar a 2.0.

## Trabajar en local con todo el proyecto

Las dependencias de otros componentes propios están declaradas dos veces en el
`.csproj`:

- **Como proyecto**, si el componente está clonado al lado, desde el repo padre
  `proyecto`, y no estás en CI. Un cambio en la dependencia se ve al momento,
  sin publicar nada, y el IDE salta a su código.
- **Como paquete con versión fija** en cualquier otro caso: en el CI y en un
  clon suelto de este repo.

Ojo: en local compilas contra el código de la dependencia **tal como está en tu
disco**, y el CI contra **la versión fija**. Si algo compila en tu máquina y no
en el CI, normalmente es que falta publicar una `-desa` de la dependencia y
subir la versión en el `PackageReference`. Para compilar como el CI:

```bash
dotnet test -p:UsarFuentesLocales=false
```

## Restaurar en local

Solo hace falta si usas los paquetes y no los proyectos: con el repo
clonado suelto, o con `-p:UsarFuentesLocales=false`. Los paquetes propios (`Comun.*`, `Apuestas.*`, `Jugadores.*`,
`Operadores.*`) vienen del registro
NuGet de GitLab, que pide credenciales. Una vez por máquina, con un token
personal con permiso `read_api`:

```bash
dotnet nuget add source \
  "https://gitlab.ivanosuna.com/api/v4/groups/41/-/packages/nuget/index.json" \
  --name gitlab-apuestas --username <tu-usuario> --password <tu-token> \
  --store-password-in-clear-text --configfile ~/.nuget/NuGet/NuGet.Config
```

El nombre `gitlab-apuestas` tiene que coincidir con el del `nuget.config` del
repo, que declara el origen sin credenciales. En macOS y Linux NuGet no puede
cifrar la contraseña, de ahí `--store-password-in-clear-text`: el fichero es
tuyo y no va a ningún repo.

## Ramas, versiones y publicación

La versión **no la escribe nadie**: se calcula con `proyecto/fases/version.sh` a partir
de la última versión aprobada (el último tag `vX.Y.Z`) y de lo que hay en **Unreleased** en
[`CHANGELOG.md`](CHANGELOG.md).

| Lo que hay en Unreleased | Sube |
|---|---|
| `Removed`, o un `**BREAKING**` en `Changed` | MAJOR (en 0.x, MINOR) |
| `Added`, `Changed` o `Deprecated` | MINOR (en 0.x, PATCH) |
| `Fixed` o `Security` | PATCH |

| Evento | Pruebas | Publica (solo si pasa todo) |
|---|---|---|
| Push a `feature/*` | Unitarias | — |
| Push a `dev` | Unitarias, integración y Sonar | Botón **publicar-desa**: `X.Y.Z-desa.N`, provisional y sin tag |
| Push a `main` | Unitarias, integración, sistema, versión y compatibilidad del API | `X.Y.Z-rc.N` y su tag |
| Botón **aceptar** (pipeline de `main`) | — | `X.Y.Z` del mismo commit que la rc, su tag, la *Release* de GitLab y el CHANGELOG de `dev` formalizado |

- **No hace falta MR.** Quien puede hacer push a `dev` o a `main` lo decide la protección
  de ramas. Lo que se garantiza es que nada se publica sin pasar sus pruebas.
- **Los tags solo los pone el pipeline, y solo en `main`**, que no se reescribe. En
  `feature/*` y en `dev` se puede hacer `rebase` y `reset`: allí no hay tags que dependan
  de los commits.
- **Cada cambio se anota en Unreleased en el mismo commit que lo introduce**, una entrada
  por línea, bajo su epígrafe. Al aceptar una versión, el pipeline pasa a `## [X.Y.Z] -
  fecha` solo las entradas que entraron en esa candidata; las que llegaron a `dev` después
  se quedan en Unreleased.
- **Para ver en local qué versión va a salir:** `sh ../../../fases/version.sh calcular`.
- **El pipeline necesita la variable `TOKEN_ESCRITURA`** (un token del proyecto o del
  grupo con `api` y `write_repository`) para poner tags, crear la *Release* y formalizar
  el CHANGELOG. El `CI_JOB_TOKEN` no puede escribir en el repo.
- **Una pre-release nunca se elige sola.** Quien la quiera la pide con su versión exacta,
  entre corchetes: `Version="[1.1.0-desa.12]"`.

### Hook antes de subir

`.githooks/pre-push` comprueba el CHANGELOG y pasa las pruebas unitarias antes de subir
una rama. Es un aviso rápido en tu máquina; lo que obliga es el pipeline. Se activa una
vez por clon:

```bash
git config core.hooksPath .githooks
```
