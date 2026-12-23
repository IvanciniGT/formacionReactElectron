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
- `Boleto.CanalDeVenta`: el canal por el que se vendió.

### Changed
- **BREAKING** `Boleto.Formalizar` y `Boleto.Reconstruir` piden el canal de venta, como último argumento.

## [0.1.0] - 2026-12-23

### Added
- Proyecto del dominio de apuestas, todavía sin modelos.

### Changed
- **BREAKING** El paquete se llama `Apuestas.Dominio`; antes, `ApuestasDeportivas.Dominio`.
