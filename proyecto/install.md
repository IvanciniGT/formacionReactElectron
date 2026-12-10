# Poner el frontal en marcha

Cómo dejar funcionando en tu máquina todo el frontal del curso, desde el repositorio recién
descargado: los paquetes, sus pruebas y las dos aplicaciones de pruebas donde se ven los
componentes.

No hace falta backend, ni base de datos, ni ninguna credencial. Todo lo que se ve usa datos
de ejemplo que van en el propio código.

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

## Si algo falla

| Qué pasa                                                         | Por qué                                                     | Qué hacer                                                                   |
| ---------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| Al arrancar: «Failed to resolve import "@apuestas-deportivas/…"» | No se ha construido, o se ha construido antes de un cambio. | `npm run build`, desde `proyecto/`.                                         |
| `npm run app` dice que no existe el script                       | No estás en `proyecto/`, o falta el `-w` con el paquete.    | Ve a `proyecto/` y copia el comando entero.                                 |
| El navegador no conecta con `localhost`                          | Vite escucha en una dirección y el navegador prueba otra.   | Arranca con `-- --host 127.0.0.1` al final y abre `http://127.0.0.1:5173/`. |
| El puerto no es el 5173                                          | Estaba ocupado y Vite ha cogido el siguiente.               | Usa la dirección que escribe Vite en la terminal.                           |
| Errores raros después de cambiar de rama                         | Dependencias o `dist/` de otra rama.                        | `npm install` y `npm run build` otra vez.                                   |
| No aparece la carpeta `BoletoComponentes`                        | Estás en la rama `main`.                                    | `git switch boleto`.                                                        |

El caso de `localhost`, entero:

```bash
npm run app -w @apuestas-deportivas/boleto-componentes -- --host 127.0.0.1
```
