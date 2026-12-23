#!/usr/bin/env bash
# Las versiones de todos los componentes, de un vistazo: la última aceptada de cada uno,
# cuánto sube con lo que tiene pendiente en su CHANGELOG y la versión que le tocaría.
#
#   proyecto/fases/versiones.sh                 todos
#   proyecto/fases/versiones.sh --pendientes    solo los que tienen algo sin aceptar
#   proyecto/fases/versiones.sh --carpetas      solo sus carpetas, una por línea
#
# No cambia nada: solo mira. Para aceptar versiones, fases/versionar.sh.
set -euo pipefail
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${aqui}/.."

# Los componentes son los del backend (cada carpeta con su src/) y los paquetes npm, en el
# orden de los workspaces: los mismos que tienen etiqueta en las pruebas.
carpetas() {
  find backend -mindepth 2 -maxdepth 2 -type d -exec test -d '{}/src' ';' -print | sort
  sed -n '/"workspaces": *\[/,/\]/p' package.json | sed -n 's/^ *"\([^"]*\)",\{0,1\}$/\1/p'
}

modo="${1:-}"
if [ "${modo}" = --carpetas ]; then carpetas; exit 0; fi

printf '%-34s %-9s %-9s %s\n' COMPONENTE ULTIMA SUBE SIGUIENTE
while IFS= read -r carpeta; do
  [ -f "${carpeta}/CHANGELOG.md" ] || continue
  version() { "${aqui}/version.sh" -C "${carpeta}" "$1"; }
  nivel="$(version nivel)"
  if [ "${modo}" = --pendientes ] && [ "${nivel}" = nada ]; then continue; fi
  ultima="$(version ultima)"; siguiente="$(version calcular)"
  # En 0.x todo baja un escalón: se enseña lo que sube de verdad, no lo que dice el CHANGELOG.
  case "${ultima}:${nivel}" in
    0.*:major) nivel=minor ;;
    0.*:minor) nivel=patch ;;
  esac
  [ "${nivel}" != nada ] || { nivel="·"; siguiente="·"; }
  printf '%-34s %-9s %-9s %s\n' "$(version nombre)" "${ultima:-ninguna}" "${nivel}" "${siguiente}"
done < <(carpetas)
