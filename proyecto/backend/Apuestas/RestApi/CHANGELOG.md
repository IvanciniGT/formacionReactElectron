# Changelog

Todos los cambios de este componente, en formato
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen
[SemVer](https://semver.org/lang/es/) y **no las escribe nadie**: el pipeline las calcula
a partir de lo que hay aquí (`.gitlab/version.sh`).

- Cada cambio se anota en **Unreleased**, en el mismo commit que lo introduce.
- Una entrada por línea, empezando por `- `, bajo su epígrafe: `Added`, `Changed`,
  `Deprecated`, `Removed`, `Fixed` o `Security`.
- Un cambio incompatible en `Changed` empieza por `**BREAKING**`.
- Al aceptar una versión, el pipeline pasa sus entradas a `## [X.Y.Z] - fecha`.

## [Unreleased]

### Added
- Se añade el campo `canalDeVenta` en los modelos de boletos, representando el canal por el que se realiza la apuesta (Mobile o Web).

## [1.1.1] - 2026-12-23

### Added
- El API HTTP del microservicio de apuestas, sin implementación: las operaciones del catálogo y de los boletos, sus rutas, sus modelos y los códigos con que se dicen los errores. De aquí sale el contrato (OpenAPI).
