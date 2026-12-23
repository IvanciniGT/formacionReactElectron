# Changelog

Todos los cambios de este proyecto, en formato
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen
[SemVer](https://semver.org/lang/es/). Como todo sale del contrato, cada versión del
contrato que cambie un esquema es una versión nueva de este paquete.

- Cada cambio se anota en **Unreleased**, en el mismo commit que lo introduce.
- Una entrada por línea, empezando por `- `, bajo su epígrafe: `Added`, `Changed`,
  `Deprecated`, `Removed`, `Fixed` o `Security`.
- Un cambio incompatible en `Changed` empieza por `**BREAKING**`.

## [Unreleased]

## [0.1.0] - 2026-12-23

### Added
- Los modelos del servidor del catálogo generados del contrato: los del API REST (`openapi.yaml`) y los mensajes del hub (`asyncapi.yaml`), todo `readonly`.
- `LIMITES_SERVIDOR`: los límites de cada campo según el contrato, por esquema.
- `ESQUEMAS_SERVIDOR` (`./esquemas`): los esquemas combinados, para inicializar los modelos del frontal.
- `InstanteServidor`: la hora del servidor que traen las respuestas y los mensajes del hub (contrato: `instante`).
- `ResultadoSeleccionServidor` y `CambioDeResultadoServidor`: el resultado de cada selección (contrato: `resultado`, `resultados`).

### Changed
- **BREAKING** `EstadoMercadoServidor` incluye `cerrado` y `anulado`, y `CambioDeMercadoServidor.estado` ya no admite `null` (contrato).
- **BREAKING** Sin `EstadoEventoNotificadoServidor`: el contrato lo une con `EstadoEvento`, que ya tiene los seis estados.
- Mocha, la cobertura y SonarQube vienen de `configuracion-frontal`: `config/mocharc.cjs`, `config/c8rc.json` solo con lo que se cubre, y sin `sonar-project.properties`.
- Instalación desde la raíz del proyecto (npm workspaces). ESLint, Prettier y las opciones base de TypeScript vienen de `@apuestas-deportivas/configuracion-frontal`; las dependencias propias, por versión y no por `file:`.

### Fixed
- `generar`: la carpeta de destino se muestra bien en Windows (salía `/C:/…`).
