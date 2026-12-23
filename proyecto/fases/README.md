# Pasar solo las pruebas que tocan: etiquetas y cambios

Tres guiones de esta carpeta responden a una pregunta: **de todo lo que hay, ¿qué pruebas puede haber
roto este cambio?** Pasarlas todas siempre es lo seguro y lo lento; estas pasan las
afectadas, y solo esas.

| Guion | Qué hace |
|---|---|
| `etiquetas-de-cambios.sh` | De unos ficheros cambiados, las etiquetas de los componentes que tocan |
| `probar-cambios.sh` | Calcula los cambios de un rango de git y lanza las fases con sus etiquetas |
| `rango-de-ci.sh` | Con qué se compara en Jenkins, según la rama |

Los usan los hooks de git y Jenkins: lo mismo en la máquina de quien desarrolla que en el
servidor.

- [La idea](#la-idea)
- [Pieza 1 · Cada prueba dice qué ejercita](#pieza-1--cada-prueba-dice-qué-ejercita)
- [Pieza 2 · Las fases filtran por etiqueta](#pieza-2--las-fases-filtran-por-etiqueta)
- [Pieza 3 · De un cambio a sus etiquetas](#pieza-3--de-un-cambio-a-sus-etiquetas)
- [Todo junto: probar-cambios.sh](#todo-junto-probar-cambiossh)
- [En Jenkins: con qué se compara](#en-jenkins-con-qué-se-compara)
- [Verlo funcionar](#verlo-funcionar)
- [Añadir pruebas o componentes sin romper esto](#añadir-pruebas-o-componentes-sin-romper-esto)
- [Límites](#límites)

## La idea

```mermaid
flowchart LR
    cambio["git diff<br/>ficheros cambiados"] --> etiquetas["etiquetas-de-cambios.sh<br/>--tag=@Apuestas.Dominio …"]
    etiquetas --> fases["fases de cada bloque<br/>probar-unitarias.sh --tag=…"]
    fases --> filtro["pruebas.sh, dentro de la imagen<br/>solo las pruebas con esa etiqueta"]
```

Una etiqueta es el nombre de un componente:

| Bloque | La etiqueta es… | Ejemplos |
|---|---|---|
| Backend | `Dominio.Componente`, que es su carpeta: `backend/Apuestas/Dominio` | `@Apuestas.Dominio`, `@Jugadores.Rest` |
| Frontal | El nombre del paquete npm sin el ámbito | `@boleto-estado`, `@app-consola` |

## Pieza 1 · Cada prueba dice qué ejercita

### Backend, unitarias e integración

Un fichero `Etiquetas.cs` en cada proyecto de pruebas, con un atributo de xUnit a nivel
de ensamblado: vale para todas las pruebas del proyecto.

```csharp
[assembly: Xunit.AssemblyTrait("Category", "Apuestas.Dominio")]
```

Una unitaria lleva una sola etiqueta: la de su componente.

### Backend, sistema

Las `@etiquetas` de la cabecera de cada `.feature`. Una prueba de sistema atraviesa todas
las capas, así que lleva la de todos los componentes que intervienen:

```gherkin
@Apuestas.Servidor @Apuestas.DatosDePrueba @Apuestas.Rest @Apuestas.RestApi
@Apuestas.Servicios @Apuestas.ServiciosApi @Apuestas.RepositoriosPostgres @Apuestas.RepositoriosApi
@Apuestas.Dominio @Apuestas.Invariantes @Jugadores.Rest @Jugadores.RestApi
…
Característica: Formalizar un boleto
```

Reqnroll convierte esas etiquetas en la misma categoría de xUnit al generar el
`.feature.cs`. Para el backend, todo acaba siendo una sola cosa: `Category`.

`Boletos.feature` lleva además las de `Jugadores.*`, porque formalizar cobra al jugador.
`Catalogo.feature` no.

### Frontal, unitarias

No hay nada que escribir: las pruebas de un paquete son las suyas.

### Frontal, integración y sistema

Dos tablas en `frontal/docker/pruebas.sh`. En cada fila, el primer paquete es el que
lanza la prueba y los demás, los que integra:

```bash
INTEGRACIONES=(
  "catalogo-servicios-impl catalogo-servicios-api catalogo-servicios-api-pruebas catalogo-modelos-servidor"
  "boleto-servicios-impl boleto-servicios-api api-modelos-servidor"
  "app-consola resguardos-servicios-api"
)
SISTEMAS=(
  "app-consola resguardos-estado resguardos-servicios-api boleto-estado boleto-servicios-impl …"
)
```

Un cambio en `boleto-servicios-api` relanza la integración de `boleto-servicios-impl`,
aunque el paquete tocado no tenga pruebas propias.

## Pieza 2 · Las fases filtran por etiqueta

Todas las fases de pruebas y la de calidad admiten `--tag=@…`, las veces que haga falta.
Sin ninguna, se pasa todo.

```bash
proyecto/backend/fases/probar-unitarias.sh --tag=@Apuestas.Dominio --tag=@Apuestas.Invariantes
proyecto/frontal/fases/probar-integracion.sh --tag=@boleto-servicios-impl
```

Quien filtra es el guion que corre dentro de la imagen de pruebas.

**Backend** (`backend/docker/pruebas.sh`):

1. El tipo de prueba sale del nombre del proyecto: `X.Pruebas`,
   `X.Pruebas.Integracion`, `X.Pruebas.Sistema`.
2. Descarta los proyectos que no llevan ninguna de las etiquetas pedidas, mirando su
   `Etiquetas.cs` y sus `.feature`. Ni se lanzan: no hay nada suyo que pasar, y su
   cobertura saldría a cero.
3. A los que quedan les pasa el filtro de xUnit:
   `dotnet test --filter "Category=Apuestas.Dominio|Category=Apuestas.Invariantes"`.
4. Uno a uno y sin parar en el primero que falle: se quiere el resultado de todos.

**Frontal** (`frontal/docker/pruebas.sh`):

- Unitarias: `npm run verify --workspace @apuestas-deportivas/<etiqueta>` por cada una.
- Integración y sistema: recorre su tabla y lanza cada fila si alguno de sus paquetes
  está entre las etiquetas pedidas.

Si ninguna prueba de ese tipo lleva las etiquetas pedidas, lo dice y termina bien:

```
Ninguna prueba de este tipo lleva esas etiquetas: nada que pasar.
```

## Pieza 3 · De un cambio a sus etiquetas

`etiquetas-de-cambios.sh` lee rutas de ficheros (relativas a la raíz del repositorio) y
escribe una sola línea. Se le dice para qué bloque:

```bash
git diff --name-only develop...HEAD | proyecto/fases/etiquetas-de-cambios.sh backend
git diff --name-only develop...HEAD | proyecto/fases/etiquetas-de-cambios.sh frontal
```

| Respuesta | Significa |
|---|---|
| `--tag=@Uno --tag=@Otro` | Los componentes tocados |
| `TODO` | Hay cambios que no son de un componente concreto: se pasa todo |
| `NADA` | Ningún cambio es de ese bloque |

Las reglas:

| Fichero cambiado | Backend | Frontal |
|---|---|---|
| `proyecto/backend/<Dominio>/<Componente>/…` | `@Dominio.Componente` | |
| `proyecto/backend/docker/…`, `proyecto/backend/fases/…` | `TODO` | |
| Otra cosa de `proyecto/backend/` (la solución, las herramientas) | `TODO` | |
| `proyecto/frontal/…/<Carpeta>/…` con `package.json` | | `@<su paquete>` |
| `proyecto/contratos/Apuestas/Catalogo/…` | | `@catalogo-contrato` |
| `proyecto/contratos/Apuestas/Api/openapi.json` | | `TODO`: no es un paquete, y lo usan varios |
| `proyecto/frontal/docker/…`, `proyecto/frontal/fases/…`, `proyecto/package.json`, `proyecto/package-lock.json` | | `TODO` |
| `proyecto/frontal/Apuestas/CatalogoServiciosApiPruebas/datos/…` | `@Apuestas.DatosDePrueba`: son también los datos del servidor | `@catalogo-servicios-api-pruebas` |
| `proyecto/compose*.yaml`, `proyecto/.dockerignore`, `proyecto/fases/…` | `TODO` | `TODO` |
| Cualquier otra cosa (`notas/`, un README de la raíz) | `NADA` | `NADA` |

## Todo junto: probar-cambios.sh

```bash
proyecto/fases/probar-cambios.sh <rango de git> <tipo> [<tipo> ...]

proyecto/fases/probar-cambios.sh develop...HEAD unitarias
proyecto/fases/probar-cambios.sh develop...HEAD unitarias integracion
proyecto/fases/probar-cambios.sh HEAD~1...HEAD unitarias integracion sistema
proyecto/fases/probar-cambios.sh develop...HEAD analizar
```

Para cada bloque, backend y frontal:

1. Saca los ficheros cambiados en el rango.
2. Pide sus etiquetas. Con `NADA`, se salta el bloque; con `TODO`, pasa las fases sin
   etiquetas.
3. Lanza la fase de cada tipo pedido (`probar-<tipo>.sh`, o `analizar.sh`) con ellas.

Si se piden la integración o el sistema del frontal, empaqueta antes el backend, que es
contra lo que van.

## En Jenkins: con qué se compara

`rango-de-ci.sh` escribe el rango que espera `probar-cambios.sh`, según la rama:

| Situación | Rango | Por qué |
|---|---|---|
| *Pull request* | `origin/<rama de destino>...HEAD` | Lo que trae la petición |
| `develop`, `release*`, `main` | `HEAD~1...HEAD` | Lo que acaba de entrar |
| Rama de trabajo | `origin/develop...HEAD` | Lo que la rama lleva de más |
| Rama de trabajo, sin `develop` | `origin/main...HEAD` | Lo mismo, contra lo que haya |

Así llama el `Jenkinsfile`:

```groovy
sh 'proyecto/fases/probar-cambios.sh "$(proyecto/fases/rango-de-ci.sh)" unitarias'
```

**Ojo si no existe `develop`**: una rama de trabajo se compara con `main`, y si `main`
está muy atrás, casi todo ha cambiado y se pasa casi todo.

## Verlo funcionar

De un fichero a sus etiquetas, sin pasar ninguna prueba:

```bash
echo proyecto/backend/Apuestas/Dominio/src/Apuestas.Dominio/Boleto.cs \
  | proyecto/fases/etiquetas-de-cambios.sh backend
# --tag=@Apuestas.Dominio

echo proyecto/contratos/Apuestas/Api/openapi.json \
  | proyecto/fases/etiquetas-de-cambios.sh frontal
# TODO

echo notas/dia13.md | proyecto/fases/etiquetas-de-cambios.sh backend
# NADA
```

Lo que pasa cada etiqueta en el backend (medido con los escenarios de `Boletos.feature`
y `Catalogo.feature`):

| Orden | Qué se lanza |
|---|---|
| `probar-unitarias.sh --tag=@Apuestas.Dominio` | Solo `Apuestas.Dominio.Pruebas`, uno de los seis proyectos de unitarias |
| `probar-unitarias.sh --tag=@Apuestas.Rest` | Nada: ese componente no tiene unitarias, y lo dice |
| `probar-sistema.sh --tag=@Apuestas.Rest` | Todos los escenarios: toda petición pasa por la capa REST |
| `probar-sistema.sh --tag=@Jugadores.Dominio` | Solo los de `Boletos.feature`, que cobran al jugador; los de `Catalogo.feature` se quedan fuera |

El mismo proyecto de pruebas de sistema pasa unos escenarios u otros según qué componente
haya cambiado.

## Añadir pruebas o componentes sin romper esto

| Si añades… | Hay que… |
|---|---|
| Un proyecto de pruebas en el backend | Llamarlo `X.Pruebas`, `X.Pruebas.Integracion` o `X.Pruebas.Sistema`, y ponerle su `Etiquetas.cs` |
| Un `.feature` | Ponerle en la cabecera las `@etiquetas` de todos los componentes por los que pasa |
| Un componente del backend por el que pasan escenarios que ya existen | Añadir su etiqueta a esos `.feature` |
| Un paquete en el frontal | Añadirlo en su sitio en los `workspaces` de `proyecto/package.json` |
| Un paquete que interviene en una integración o en el sistema del frontal | Apuntarlo en `INTEGRACIONES` o `SISTEMAS`, en `frontal/docker/pruebas.sh` |
| Una carpeta nueva de infraestructura | Decidir en `etiquetas-de-cambios.sh` si un cambio en ella es `TODO` |

## Los otros guiones de esta carpeta: las versiones

No son de pruebas, pero van aquí porque también valen para todos los componentes y usan
los mismos nombres que las etiquetas.

| Guion | Qué hace |
|---|---|
| `version.sh` | La versión de un componente: `nombre`, `ultima`, `nivel`, `calcular`, `comprobar`, `notas`, `formalizar` |
| `versiones.sh` | La tabla con las de todos; `--pendientes` para los que tienen algo sin aceptar |
| `versionar.sh` | Acepta versiones: formaliza los `CHANGELOG.md`, hace un commit y pone los tags. `--simular` para ver antes qué haría |

```bash
proyecto/fases/versiones.sh --pendientes
proyecto/fases/version.sh -C proyecto/frontal/Apuestas/BoletoEstado calcular
proyecto/fases/versionar.sh --simular
```

El tag de una versión es `<etiqueta>/vX.Y.Z`: `Apuestas.RestApi/v1.2.0`,
`boleto-estado/v0.1.1`. Explicado en el [README de proyecto](../README.md#versiones).

## Límites

- **Las etiquetas de los `.feature` y las tablas del frontal se mantienen a mano.** Nada
  comprueba que la lista sea la real. Si falta una, un cambio en ese componente no
  relanzará la prueba, y no avisa nadie.
- **Las dependencias entre componentes no se siguen.** Un cambio en `Apuestas.Dominio`
  lanza las unitarias del dominio, no las de quien lo usa. Lo que lo cubre es que las
  pruebas de integración y de sistema sí llevan su etiqueta.
- **Ante la duda, `TODO`.** Lo que no se sabe de quién es se trata como de todos: es
  lento, pero no deja pasar nada.
