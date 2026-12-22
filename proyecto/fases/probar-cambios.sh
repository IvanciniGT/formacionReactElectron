#!/usr/bin/env bash
# Pasa las pruebas a las que afecta un cambio, y solo esas.
#
#   proyecto/fases/probar-cambios.sh <rango de git> <tipo> [<tipo> ...]
#   proyecto/fases/probar-cambios.sh develop...HEAD unitarias integracion
#
# Mira qué ficheros cambian en el rango, deduce los componentes tocados y lanza, en cada
# bloque, las fases pedidas con sus etiquetas. Es lo que usan el hook de git y Jenkins:
# lo mismo en la máquina de quien desarrolla que en el servidor.
set -euo pipefail
rango="${1:?Indica el rango de git (por ejemplo develop...HEAD)}"; shift
[ "$#" -gt 0 ] || { echo "Indica qué pasar: unitarias, integracion, sistema, analizar"; exit 2; }
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
proyecto="${aqui}/.."

cambios="$(git -C "${proyecto}" diff --name-only "${rango}")"
necesita_backend=no   # la integración y el sistema del frontal van contra la imagen del backend

for bloque in backend frontal; do
  etiquetas="$(echo "${cambios}" | "${aqui}/etiquetas-de-cambios.sh" "${bloque}")"
  case "${etiquetas}" in
    NADA) echo "── ${bloque}: sin cambios, nada que probar"; continue ;;
    TODO) echo "── ${bloque}: cambios generales, se pasa todo"; etiquetas="" ;;
    *)    echo "── ${bloque}: ${etiquetas}" ;;
  esac
  for tipo in "$@"; do
    fase="${proyecto}/${bloque}/fases/probar-${tipo}.sh"
    [ -x "${fase}" ] || fase="${proyecto}/${bloque}/fases/${tipo}.sh"     # «analizar» no es una prueba
    [ -x "${fase}" ] || continue      # no todos los bloques tienen todas las fases
    if [ "${bloque}" = frontal ] && { [ "${tipo}" = integracion ] || [ "${tipo}" = sistema ]; } && [ "${necesita_backend}" = no ]; then
      "${proyecto}/backend/fases/empaquetar.sh"; necesita_backend=si
    fi
    echo "── ${bloque}: ${tipo}"
    # shellcheck disable=SC2086  # las etiquetas son varios argumentos, a propósito
    "${fase}" ${etiquetas}
  done
done
