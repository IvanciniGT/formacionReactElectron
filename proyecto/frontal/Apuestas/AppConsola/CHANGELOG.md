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

### Added
- Instalador de la consola para macOS (`.dmg`), Windows (`.exe`) y Linux (AppImage), con `npm run instalador`.

## [0.1.0] - 2026-12-23

### Added
- La consola de sala, en Electron: el puesto desde el que se apuesta en un local y se entrega el resguardo en papel. Usa el mismo estado, los mismos servicios y los mismos componentes que la aplicación web, y añade lo que un navegador no puede hacer: imprimir sin preguntar y guardar la copia de la sala en disco.
