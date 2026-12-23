# Changelog

Todos los cambios de este proyecto, en formato
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen
[SemVer](https://semver.org/lang/es/).

- Cada cambio se anota en **Unreleased**, en el mismo commit que lo introduce.
- Una entrada por línea, empezando por `- `, bajo su epígrafe: `Added`, `Changed`,
  `Deprecated`, `Removed`, `Fixed` o `Security`.
- Un cambio incompatible en `Changed` empieza por `**BREAKING**`.

## [Unreleased]

## [0.1.0] - 2026-12-23

### Added
- La interfaz `ServicioEventos`: tipos, eventos, detalle, mercados por grupo y cambios en tiempo real como `Observable`.
- Los modelos del frontal (`Evento`, `Mercado`, `Seleccion`…), con fechas como `Date` y datos derivados para la pantalla (`enDirecto`, `seAdmitenApuestas`, `hayMas`).
- `CambioEnEvento` como unión discriminada, y `comprobarExhaustivo` para tratar todos sus casos.
- `LIMITES` del frontal, escritos a mano: tamaños y valores que pueden llegar en cada campo de texto o de cuota, enlazado desde el TSDoc de cada campo.
- `CrearServicioEventos`, la forma de la fábrica que exporta cada implementación, y `ConfiguracionServicioEventos` con `comprobarConfiguracion` y `ConfiguracionNoValidaError`.
- `ServicioEventos.cerrar()`, para liberar lo que el servicio tenga abierto.
- `npm run inicializar-modelos`: el día 0 de los modelos, los `LIMITES` y la tabla de correspondencias, desde el contrato. No pisa ficheros existentes.
- Detector de divergencias con los modelos del servidor (`npm run divergencias`): avisa de campos sin equivalente, valores de estado distintos y constantes que no coinciden.
- Errores `EventoNoEncontradoError`, `PeticionIncorrectaError`, `ServicioNoDisponibleError`, `SuscripcionDuplicadaError` y `DemasiadasSuscripcionesError`, la unión `ErrorServicioEventos`, y los `@throws` de cada método. `PeticionIncorrectaError.parametro`: el parámetro que no vale.
- `instante` (la hora del servidor al contestar, como `Date`) en `EventoDetalle`, `PaginaEventos`, `MercadosDeGrupo` y en cada `CambioEnEvento`.
- `Evento.nuevoComienzo`: la fecha nueva de un evento aplazado, o `null`. También en el cambio de estado.
- `ResultadoSeleccion` y `Seleccion.resultado` (`ganadora`, `perdedora`, `anulada` o `null`), y `CambioDeMercado.resultados` con todos los que ya se saben del mercado.

### Changed
- Mocha, la cobertura y SonarQube vienen de `configuracion-frontal`: `config/mocharc.cjs`, `config/c8rc.json` solo con lo que se cubre, y sin `sonar-project.properties`.
- Instalación desde la raíz del proyecto (npm workspaces). ESLint, Prettier y las opciones base de TypeScript vienen de `@apuestas-deportivas/configuracion-frontal`; las dependencias propias, por versión y no por `file:`.
- **BREAKING** `EstadoEventoFinal` ya no incluye `aplazado`: un evento aplazado sigue recibiendo cambios (su fecha nueva). Los cambios de un evento terminan al finalizar o cancelarse.
- **BREAKING** Los eventos se ven en todos sus estados: `EventoNoEncontradoError` es solo «no existe».
- El TSDoc de `FiltroEventos.desde`/`hasta` dice la ventana por defecto del contrato (un mes antes y un mes después de la hora del servidor).
- **BREAKING** `EstadoMercado` incluye `cerrado` y `anulado`: esos mercados se siguen viendo. `CambioDeMercado.estado` ya no puede ser `null`, y `resultados` es obligatorio (vacío si no se sabe ninguno).

### Fixed
- `divergencias`: los imports del fichero de pares se escriben con «/» también en Windows, donde `relative()` da «\».
