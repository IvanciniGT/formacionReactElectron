# Ponerlo en marcha

Cómo dejar funcionando en tu máquina todo el frontal del curso, desde el repositorio recién
descargado: los paquetes, sus pruebas y las dos aplicaciones de pruebas donde se ven los
componentes.

No hace falta backend, ni base de datos, ni ninguna credencial. Todo lo que se ve usa datos
de ejemplo que van en el propio código.

Eso es la primera parte. La segunda, más abajo, es [el sistema completo](#el-sistema-completo-backend-web-y-consola):
el servidor con su base de datos, la aplicación web y la consola de sala. Para esa sí hace
falta Docker.

## Qué necesitas

| Herramienta | Versión | Cómo comprobarla |
| ----------- | ------- | ---------------- |
| Node.js     | 24      | `node -v`        |
| npm         | 11      | `npm -v`         |
| Git         |         | `git --version`  |

Son las versiones con las que está probado. npm viene con Node.

## Los pasos

```bash
# 1. Descargar el repositorio
git clone https://github.com/IvanciniGT/formacionReactElectron.git
cd formacionReactElectron

# 2. El boleto de apuesta está en la rama «boleto»
git switch boleto

# 3. Todo lo de npm se hace desde la carpeta proyecto/
cd proyecto

# 4. Instalar las dependencias de todos los paquetes (una sola vez)
npm install

# 5. Construir los paquetes, en orden
npm run build

# 6. Arrancar la aplicación de pruebas del boleto
npm run app -w @apuestas-deportivas/boleto-componentes
```

Al arrancar, Vite escribe la dirección en la terminal. Normalmente es
<http://localhost:5173/>. Para pararla, `Ctrl + C`.

El paso 2 solo hace falta mientras el boleto no esté en la rama `main`.

### Por qué hay que construir antes de arrancar

El proyecto son varios paquetes que se usan unos a otros (el de componentes usa el de estado,
que usa el del catálogo…). Cada uno usa de sus vecinos lo **construido**, la carpeta `dist/`,
que no está en el repositorio: se genera con `npm run build`. Sin ese paso, las aplicaciones
no encuentran los paquetes de los que dependen.

## Las dos aplicaciones de pruebas

No son la aplicación final: son páginas para ver los componentes y tocarlos.

### La del boleto

```bash
npm run app -w @apuestas-deportivas/boleto-componentes
```

| Dirección  | Qué se ve                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------- |
| `/`        | Todo junto: los mercados a la izquierda y el boleto en su panel, a la derecha, con el store. |
| `/#suelto` | El boleto solo, sin store.                                                                   |

Qué probar en la primera:

- Pulsa una cuota: el panel entra de golpe y la selección se imprime en el boleto.
- Elige dos del mismo mercado: el boleto pasa a apuestas sueltas, y la tercera se bloquea.
- Cambia el importe con − y +.
- Mantén pulsado el botón azul hasta que caiga el sello. Si sueltas antes, no se valida.
- Pulsa «Cortar y pedir otro»: el boleto cae a la bandeja «Mis boletos», y desde ahí se
  puede volver a ver.
- Con algo en el boleto, pulsa «Baloncesto»: el panel avisa de que te vas sin validar.

### La del catálogo

```bash
npm run app -w @apuestas-deportivas/catalogo-componentes
```

Tiene una página por componente, con un menú: el listado de eventos, la píldora de estado, el
botón de selección y la tarjeta de mercado, cada uno suelto y conectado al store.

Las dos se pueden tener arrancadas a la vez: la segunda coge el puerto siguiente.

## Las pruebas

Desde `proyecto/`:

```bash
# Las de un paquete
npm run test -w @apuestas-deportivas/boleto-componentes

# Todo lo que tiene que pasar un paquete: tipos, lint, formato y pruebas con cobertura
npm run verify -w @apuestas-deportivas/boleto-componentes
```

También se puede entrar en la carpeta de un paquete y lanzar ahí `npm test` o
`npm run verify`.

`npm run verify` sin `-w`, desde `proyecto/`, construye y verifica todos los paquetes
seguidos.

## Los paquetes

Los de este tramo del curso. El nombre de la segunda columna es el que se pone detrás de
`-w`.

| Carpeta                                | Paquete                                      | Qué es                                                          |
| -------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| `frontal/Comun/MaquinaEstados`         | `@apuestas-deportivas/maquina-estados`       | Lo genérico de las máquinas de estados de los componentes.      |
| `frontal/Apuestas/CatalogoEstadoBueno` | `@apuestas-deportivas/catalogo-estado-bueno` | El estado del catálogo (Redux): eventos, mercados, selecciones. |
| `frontal/Apuestas/BoletoEstado`        | `@apuestas-deportivas/boleto-estado`         | El estado del boleto (Redux), sus cuentas y sus reglas.         |
| `frontal/Apuestas/CatalogoComponentes` | `@apuestas-deportivas/catalogo-componentes`  | Los componentes del catálogo.                                   |
| `frontal/Apuestas/BoletoComponentes`   | `@apuestas-deportivas/boleto-componentes`    | Los componentes del boleto.                                     |

Cada paquete tiene su `README.md`, y cada componente con máquina de estados, el suyo, con el
dibujo de la máquina.

Un ejemplo del estado global entero (el catálogo, dos apuestas hechas y un boleto a medias)
está en `notas/estado-global-ejemplo.json`, en la raíz del repositorio.

## Si cambias código

- **En un componente o en su app de pruebas**: con la app arrancada, el navegador se
  actualiza solo.
- **En un paquete del que depende otro** (los de estado, la máquina de estados): el otro no
  lo ve hasta que se vuelve a construir.

  ```bash
  npm run build -w @apuestas-deportivas/boleto-estado
  ```

  O `npm run build`, que los construye todos.

## El sistema completo: backend, web y consola

Lo anterior son los componentes sueltos, con datos de ejemplo. Esto es la aplicación de
verdad: un servidor .NET con su PostgreSQL, la web del jugador y la consola de sala en
Electron, hablándose.

### Qué necesitas además

| Herramienta | Para qué | Cómo comprobarla |
| ----------- | -------- | ---------------- |
| Docker, con `buildx` y `compose` | Construir y arrancar el servidor, la base de datos y la web; pasar las pruebas como Jenkins | `docker version` y `docker compose version` |
| SDK de .NET 10 | Solo si vas a tocar el backend | `dotnet --version` |

Para arrancar el sistema y verlo no hace falta .NET: se compila dentro de Docker.

### Arrancarlo

Desde la raíz del repositorio (la carpeta que contiene `proyecto/`):

```bash
# 1. Construir las dos imágenes. La primera vez tarda unos minutos; después reutiliza capas.
proyecto/backend/fases/empaquetar.sh
proyecto/frontal/fases/empaquetar.sh

# 2. Arrancar la base de datos, el servidor y la web
cd proyecto
docker compose up -d

# 3. Comprobar que está arriba
docker compose ps
curl -s http://localhost:5080/salud
```

| Qué | Dirección |
| --- | --------- |
| La aplicación web | <http://localhost:8080> |
| El API del servidor | <http://localhost:5080/v1/eventos> |
| El contrato del API | <http://localhost:5080/openapi/v1.json> |

La base de datos empieza vacía en cada arranque y el servidor la rellena con datos de
prueba. Un simulador mueve las cuotas y hace apuestas de otros jugadores, para que se vea
vida. No hay inicio de sesión: eres siempre el mismo jugador de prueba.

Para pararlo y borrarlo todo:

```bash
docker compose down
```

En Windows, los guiones `.sh` se lanzan desde Git Bash o desde WSL.

### La consola de sala

Con el sistema arrancado, desde `proyecto/`:

```bash
npm ci
npm run build
npm run arrancar -w @apuestas-deportivas/app-consola
```

Se abre una ventana de escritorio con los mismos eventos que la web. Al validar un boleto,
cuando el servidor lo confirma, la consola genera el resguardo en PDF y guarda una copia.
Dónde, y cómo cambiarlo, lo dice su [README](frontal/Apuestas/AppConsola/README.md).

### Trabajar con recarga, sin reconstruir imágenes

Cada cosa en una terminal:

```bash
# La base de datos, en Docker
cd proyecto && docker compose up -d bbdd

# El servidor, con dotnet (escucha en http://localhost:5080)
cd proyecto/backend && dotnet run --project Apuestas/Servidor/src/Apuestas.Servidor

# La web, con Vite (http://localhost:5173)
cd proyecto && npm run dev -w @apuestas-deportivas/app-web

# O la consola
cd proyecto && npm run dev -w @apuestas-deportivas/app-consola
```

Si ya tienes arriba el sistema entero con `docker compose up -d`, el servidor de Docker
ocupa el puerto 5080: para usar el de `dotnet run`, para antes el del contenedor con
`docker compose stop backend`.

### Las pruebas, como las pasa Jenkins

Desde la raíz del repositorio. Todo corre en contenedores:

```bash
proyecto/backend/fases/probar-unitarias.sh
proyecto/backend/fases/probar-integracion.sh
proyecto/backend/fases/probar-sistema.sh

proyecto/frontal/fases/probar-unitarias.sh
proyecto/frontal/fases/probar-integracion.sh
proyecto/frontal/fases/probar-sistema.sh
```

Para pasar solo las de un componente, `--tag=@Apuestas.Dominio` o `--tag=@boleto-estado`.
Está explicado en [fases/README.md](fases/README.md).

### Antes de tu primer commit

```bash
git config core.hooksPath .githooks
```

Activa el formateo automático al hacer commit. Sin él, un fichero sin formato pasa en tu
máquina y rompe el pipeline.

### Dónde seguir leyendo

| Quiero saber… | Está en |
| ------------- | ------- |
| Cómo está montado todo y todos los comandos | [README.md](README.md) |
| Las capas del backend, migraciones, contrato | [backend/README.md](backend/README.md) |
| Los paquetes del frontal y cómo se prueban | [frontal/README.md](frontal/README.md) |
| Jenkins y SonarQube | [ci/jenkins/README.md](ci/jenkins/README.md) |
| Un cambio completo, de la base de datos a la pantalla | [El ejercicio del canal de venta](../notas/ejercicio-canal-de-venta.md) |

## Si algo falla

| Qué pasa                                                         | Por qué                                                     | Qué hacer                                                                   |
| ---------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| Al arrancar: «Failed to resolve import "@apuestas-deportivas/…"» | No se ha construido, o se ha construido antes de un cambio. | `npm run build`, desde `proyecto/`.                                         |
| `npm run app` dice que no existe el script                       | No estás en `proyecto/`, o falta el `-w` con el paquete.    | Ve a `proyecto/` y copia el comando entero.                                 |
| El navegador no conecta con `localhost`                          | Vite escucha en una dirección y el navegador prueba otra.   | Arranca con `-- --host 127.0.0.1` al final y abre `http://127.0.0.1:5173/`. |
| El puerto no es el 5173                                          | Estaba ocupado y Vite ha cogido el siguiente.               | Usa la dirección que escribe Vite en la terminal.                           |
| Errores raros después de cambiar de rama                         | Dependencias o `dist/` de otra rama.                        | `npm install` y `npm run build` otra vez.                                   |
| No aparece la carpeta `BoletoComponentes`                        | Estás en la rama `main`.                                    | `git switch boleto`.                                                        |
| `docker compose up` no encuentra `apuestas-backend:local`        | Compose no construye las imágenes: las hacen las fases.     | `proyecto/backend/fases/empaquetar.sh` y `proyecto/frontal/fases/empaquetar.sh`. |
| La web carga pero no salen eventos                               | El servidor no ha terminado de arrancar, o está caído.      | `docker compose ps` y `docker compose logs backend`.                        |
| La consola se abre pero no conecta                               | El backend no está en `http://localhost:5080`.              | Arranca el sistema, o indica otro con `CONSOLA_URL_BACKEND`.                |
| Un puerto está ocupado al arrancar                               | Otro programa usa el 8080, el 5080 o el 5432.               | `PUERTO_FRONTAL=8090 docker compose up -d` (también `PUERTO_BACKEND` y `PUERTO_BBDD`). |
| Jenkins falla con «Code style issues found»                      | Un fichero sin formato de Prettier.                         | `npm run format` desde `proyecto/`, y activa los hooks.                     |

El caso de `localhost`, entero:

```bash
npm run app -w @apuestas-deportivas/boleto-componentes -- --host 127.0.0.1
```
