# Apuestas.DatosDePrueba

Deja una base de datos vacía lista para probar: carga el catálogo del TCK del frontal y un
jugador con saldo, y pone el reloj del servidor en la hora de esos datos.

- Paquete NuGet: `Apuestas.DatosDePrueba`.
- Espacio de nombres: `Apuestas.DatosDePrueba`. El registro en el contenedor
  (`RegistroDatosDePrueba`) está en `Microsoft.Extensions.DependencyInjection`.

## Lo que no es

- **No es parte del servidor.** Se añade al construirlo, o no. Un servidor compilado sin
  él no lleva ni una línea de su código.
- **No tiene los datos.** El catálogo es un fichero del frontal,
  `frontal/Apuestas/CatalogoServiciosApiPruebas/datos/catalogo.json`, que aquí solo se
  incrusta. Hay una sola copia, y es la suya.
- **No es una migración.** No crea tablas: las da por hechas. Las crean las migraciones de
  los repositorios.
- **No se salta las reglas.** Todo pasa por el dominio y por el validador, como si lo
  hubiera dado de alta un operador. Unos datos de prueba que no cumplen las invariantes
  no entran.
- **No vacía la base de datos.** Eso lo hace el [servidor](../Servidor/README.md#datos-de-prueba),
  cuando lleva este componente. Aquí solo se carga, y solo si está vacía.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"] -. "solo con -p:ConDatosDePrueba=true" .-> Datos["Apuestas.DatosDePrueba"]
    Datos --> ARepoApi["Apuestas.RepositoriosApi<br/>(IRepositorioCatalogo)"]
    Datos --> ADominio["Apuestas.Dominio"]
    Datos --> JRepoApi["Jugadores.RepositoriosApi<br/>(IRepositorioJugadores)"]
    Datos --> JDominio["Jugadores.Dominio"]
    Datos --> Validacion["Comun.Validacion<br/>(IValidador)"]
    Datos --> AspNet["Microsoft.AspNetCore.App<br/>(FrameworkReference)"]
    Datos -. "EmbeddedResource" .-> Json[/"frontal/Apuestas/CatalogoServiciosApiPruebas/<br/>datos/catalogo.json"/]
```

Son las referencias del `.csproj`. Depende de las **interfaces** de los repositorios de
los dos dominios, no de PostgreSQL: guarda donde guarde el servidor.

El único que lo referencia es `Apuestas.Servidor`, y con una condición: la referencia solo
existe si se compila con `-p:ConDatosDePrueba=true`.

## Lo que hace

### Carga el catálogo

`CargadorDeDatosDePrueba` es un `IHostedService`: se ejecuta una vez, al arrancar el
servidor.

1. Si el catálogo ya tiene algún evento (`IRepositorioCatalogo.HayEventos`), **no hace
   nada**.
2. Lee `catalogo.json`, que va incrustado en el ensamblado.
3. Construye los grupos, los tipos y los eventos con los `Reconstruir` del dominio. Cada
   selección entra con su cuota como cuota inicial y con tendencia `Igual`: recién
   cargada, todavía no se ha movido.
4. Valida con `IValidador` cada grupo, cada tipo, cada evento, cada mercado y cada
   selección, uno a uno: el validador no baja a los hijos.
5. Guarda: `GuardarGrupos`, `GuardarTipos` y un `GuardarEvento` por evento.

Lo que trae hoy ese fichero:

> **⚠️ Esta tabla es una copia y puede estar desfasada.** La única fuente es
> `catalogo.json`. Si no coinciden, lo que vale es el fichero.

| | |
|---|---|
| Grupos de mercados | `principales`, `goles`, `goleadores`, `puntos` |
| Tipos de evento | `Partido de fútbol`, `Partido de baloncesto` |

| Evento | Estado | Comienzo (UTC) |
|---|---|---|
| Real Madrid - FC Barcelona | `programado` | 11 de mayo de 2030, 19:00 |
| Atlético de Madrid - Sevilla FC | `enJuego` | 11 de mayo de 2030, 16:00 |
| Real Madrid Baloncesto - FC Barcelona Basket | `programado` | 12 de mayo de 2030, 18:30 |
| Valencia CF - Real Betis | `finalizado` | 10 de mayo de 2030, 19:00 |

### Crea el jugador de prueba

Si no existe ya (`IRepositorioJugadores.Obtener`), crea uno **activo, con su documento de
identidad validado y un depósito**: listo para apostar.

| | |
|---|---|
| Id | `7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11` (`Datos.JugadorId`) |
| Nombre | Ana Pérez Gómez |
| Correo | `ana@ejemplo.es` |
| Saldo | 500 (`Datos.SaldoDelJugador`), con un movimiento de depósito |

Su id es fijo para que la autenticación de prueba del servidor pueda decir «siempre este»
sin preguntarle a nadie: es el valor de `Autenticacion:JugadorDePrueba`.

### Pone el reloj en la hora de los datos

`RelojDeLosDatos` es un `TimeProvider` que **arranca en `Datos.Hora`** —las 18:00 UTC del
11 de mayo de 2030— **y avanza como el de verdad**.

A esa hora hay un partido en juego, otro que empieza en una hora, otro mañana y otro que
acabó ayer. Es la misma hora del TCK del frontal.

Hace falta porque los partidos de los datos son de 2030, y las listas enseñan por defecto
el último mes y el próximo: con el reloj del sistema quedarían fuera de cualquier lista.

### Lo fijo, para quien tenga que referirse a ello

La clase pública `Datos`:

| Miembro | Valor |
|---|---|
| `Datos.Hora` | `2030-05-11T18:00:00Z` |
| `Datos.JugadorId` | `7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11` |
| `Datos.SaldoDelJugador` | `500` |

## Cuándo se compila dentro

Los datos de prueba no se activan: **se añaden**. En el `.csproj` del servidor, la
propiedad `ConDatosDePrueba` añade la referencia a este proyecto y define el símbolo
`DATOS_DE_PRUEBA`, que es lo que hace que `Program.cs` llame a `AgregarDatosDePrueba`… y
lo que hace que exista el código que vacía la base de datos.

| Cómo se construye | Qué hay que decir | Si no se dice |
|---|---|---|
| Con `dotnet` | `-p:ConDatosDePrueba=true` | No se añaden. |
| Con las fases de Docker (`backend/fases/*.sh`) | La variable de entorno `CON_DATOS_DE_PRUEBA` | `true`: se añaden. |
| Con `codigo.Dockerfile` a mano, sin `docker-bake.hcl` | El argumento `CON_DATOS_DE_PRUEBA` | `false`: no se añaden. |

Así que **la imagen que hacen las fases los lleva, salvo que se pida lo contrario**. Para
una imagen que se entrega, desde `proyecto/`:

```bash
CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false VERSION=1.2.3 backend/fases/empaquetar.sh
```

El contexto de las imágenes es `proyecto/` entero, y no `backend/`, justamente por esto:
`codigo.Dockerfile` tiene que copiar `catalogo.json`, que está en el frontal.

## Cómo se activa

Compilado dentro, **carga siempre**: no hay ninguna clave que lo apague. Lo que se puede
configurar son dos cosas, una de aquí y otra del servidor:

| Clave | Variable de entorno | Quién la lee | Qué es | Por defecto |
|---|---|---|---|---|
| `DatosDePrueba:RelojDeLosDatos` | `DatosDePrueba__RelojDeLosDatos` | Este componente | `false` para usar la hora de verdad. | `true` |
| `DatosDePrueba:Reiniciar` | `DatosDePrueba__Reiniciar` | `Program.cs` del servidor | Vaciar las tablas de apuestas y de jugadores en cada arranque. | `true` |

> **⚠️ Con los valores por defecto, cada arranque borra la base de datos y la vuelve a
> cargar.** Así cada arranque parte de lo mismo, sin los boletos ni las cuotas movidas del
> anterior. Con `DatosDePrueba:Reiniciar` a `false` lo que hubiera se conserva, y el
> cargador, si encuentra eventos, no carga nada.

El orden de las llamadas en `Program.cs` importa: **`AgregarDatosDePrueba` va antes de
registrar el reloj del sistema.** El primero que se registra es el que vale, y el servidor
registra el suyo con `TryAddSingleton`, que no pisa al que ya esté.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `CargadorDeDatosDePrueba.cs` | El servicio que carga, y los registros con la forma del fichero (`CatalogoDeDatos`, `TipoDeDatos`, `EventoDeDatos`, `MercadoDeDatos`, `SeleccionDeDatos`). |
| `DatosDePrueba.cs` | La clase `Datos`. |
| `RelojDeLosDatos.cs` | El reloj. |
| `RegistroDatosDePrueba.cs` | `AgregarDatosDePrueba(IConfiguration)`. |
| `Apuestas.DatosDePrueba.csproj` | Incrusta `catalogo.json` con el nombre lógico `catalogo.json`. |

**Los datos son los del TCK del frontal.** Así las pruebas de caja negra del frontal se
pueden pasar contra este backend con los datos que esperan. Por eso el fichero no se copia
aquí: se enlaza desde su sitio.

**Se puede arrancar las veces que haga falta.** Si la base de datos ya tiene algo, el
cargador no toca nada. Lo comprueba por separado para el catálogo y para el jugador.

**Por los repositorios, no con SQL.** El cargador no sabe que debajo hay PostgreSQL.

**La forma del fichero no es la del contrato.** Es la mínima para escribir los datos a
mano. Los estados vienen como texto y se leen sin distinguir mayúsculas (`enJuego` →
`EstadoEvento.EnJuego`).

**El reloj se desplaza, no se para.** `RelojDeLosDatos` calcula una vez la diferencia
entre `Datos.Hora` y la hora de verdad, y la suma siempre. Un minuto después de arrancar
son las 18:01 de 2030.

**Lo que falla, falla al arrancar.** Si falta el recurso, si el fichero está vacío o si un
dato no pasa la validación, el servicio lanza en `StartAsync` y el servidor no arranca.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`.

Lo ejercitan las pruebas de sistema del servidor
([`Apuestas.Servidor.Pruebas.Sistema`](../Servidor/README.md#pruebas)), que **dependen de
estos datos**: sus escenarios nombran los partidos, cuentan cuatro eventos y dos tipos, y
esperan las cuotas iniciales y los 500 de saldo. Sus dos características llevan la
etiqueta `@Apuestas.DatosDePrueba`. En Docker, desde `proyecto/`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.DatosDePrueba
```

Un cambio en `catalogo.json` cuenta como un cambio de este componente:
`proyecto/fases/etiquetas-de-cambios.sh` le pone la etiqueta `Apuestas.DatosDePrueba`.

Y al revés: **cambiar `catalogo.json` puede romper esas pruebas** sin tocar una línea del
backend. Quitar un partido o cambiarle la cuota a «Gana el Madrid» las pone en rojo.

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.DatosDePrueba.slnx
```

`ApuestasDeportivas.slnx` lo incluye, así que se compila siempre, aunque el servidor no lo
lleve. Que compile no quiere decir que esté dentro: eso lo decide `-p:ConDatosDePrueba=true`.

Para compilarlo hace falta el frontal al lado: la ruta de `catalogo.json` sale de
`$(RaizBackend)../frontal/…`. Con este componente clonado suelto, no compila.

**Referencias en local y en CI.** Cada dependencia propia está dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y
como `PackageReference` con versión exacta (`[0.1.0-desa.1]` para
`Apuestas.RepositoriosApi`, `Apuestas.Dominio`, `Jugadores.RepositoriosApi` y
`Jugadores.Dominio`; `[1.0.0-desa.1]` para `Comun.Validacion`) en otro caso.
`Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI` valga `true`.
Para compilar como el CI: `dotnet build -p:UsarFuentesLocales=false`, con el registro
NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

## Lo que todavía no hay

- **Pruebas propias.** `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y
  ningún proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente
  no pasarían tal como está.
- **Una forma de vivir fuera del repo padre.** Depende de un fichero de otro bloque, por
  ruta. El día que cada componente sea un repositorio, `catalogo.json` tendrá que llegar
  de otra manera.
- **El servidor lo consume solo como proyecto.** La referencia desde `Apuestas.Servidor`
  no tiene la alternativa por paquete que tienen las demás.
- **`DatosDePrueba:Reiniciar` no está aquí.** La clave lleva el nombre de este componente,
  pero la lee y la ejecuta `Program.cs` del servidor. El comentario de
  `AgregarDatosDePrueba` solo documenta `RelojDeLosDatos`.
- **Boletos de ejemplo.** El jugador empieza sin ninguna apuesta, y por tanto sin ningún
  boleto anterior al canal de venta: no hay datos con `NO_INFORMADO`.
- **Más de un jugador.** Solo Ana. Los del simulador los crea el simulador.
- **Una carga atómica.** Los eventos se guardan uno a uno: si el tercero falla, quedan dos
  guardados, y en el siguiente arranque el cargador ve que hay eventos y no carga el
  resto. Con `DatosDePrueba:Reiniciar` a `true` no se nota, porque antes se vacía todo.
