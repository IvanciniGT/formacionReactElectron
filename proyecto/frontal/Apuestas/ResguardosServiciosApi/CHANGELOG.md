# Changelog

Todos los cambios de este paquete, en formato
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen
[SemVer](https://semver.org/lang/es/) y **no las escribe nadie**: salen de lo que hay aquí
(`proyecto/fases/version.sh`).

- Cada cambio se anota en **Unreleased**, en el mismo commit que lo introduce.
- Una entrada por línea, empezando por `- `, bajo su epígrafe: `Added`, `Changed`,
  `Deprecated`, `Removed`, `Fixed` o `Security`.
- Un cambio incompatible en `Changed` empieza por `**BREAKING**`.
- Al aceptar una versión (`proyecto/fases/versionar.sh`), sus entradas pasan a
  `## [X.Y.Z] - fecha`.

## [Unreleased]

## [0.1.0] - 2026-12-23

### Added
- Lo único que una aplicación sabe de emitir resguardos de apuesta (el papel que se lleva el jugador y la copia que se queda la sala): la interfaz del servicio, sus modelos y sus errores. Sin implementación: la de verdad necesita una impresora y un disco, y eso solo lo tiene la consola de Electron.
