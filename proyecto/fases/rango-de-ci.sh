#!/usr/bin/env bash
# Con qué se compara en el servidor de integración para saber qué ha cambiado. Escribe el
# rango de git que espera probar-cambios.sh.
#
#   pull request              su rama de destino           (CHANGE_TARGET)
#   develop, release*, main   el commit anterior
#   rama de trabajo           develop, o main si aún no hay develop
set -euo pipefail
rama="${BRANCH_NAME:?Falta BRANCH_NAME (lo pone Jenkins)}"

if [ -n "${CHANGE_TARGET:-}" ]; then
  echo "origin/${CHANGE_TARGET}...HEAD"
elif [ "${rama}" = develop ] || [ "${rama}" = main ] || [ "${rama#release}" != "${rama}" ]; then
  echo "HEAD~1...HEAD"
elif git rev-parse --verify --quiet origin/develop > /dev/null; then
  echo "origin/develop...HEAD"
else
  echo "origin/main...HEAD"
fi
