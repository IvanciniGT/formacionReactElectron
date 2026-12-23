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
- El canal de venta de los boletos: al formalizar se lee de la petición (sin él, queda como no informado) y al devolver un boleto se dice, salvo que no se informara. El canal del contrato y el interno son tipos distintos, y aquí se convierten.

## [0.1.0] - 2026-12-23

### Added
- La cara HTTP del microservicio de apuestas: los puntos de entrada del catálogo y de los boletos, el hub de tiempo real, y cómo se dicen los errores.
