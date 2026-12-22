#!/usr/bin/env bash
# Fase 4 · Pruebas de sistema (Cucumber): el servidor entero, con su base de datos recién
# cargada, y los escenarios hablándole por HTTP desde otro contenedor.
#
# El simulador va parado: con las cuotas moviéndose solas no hay resultado que esperar.
#   backend/fases/probar-sistema.sh --tag=@…   solo los escenarios de esos componentes
source "$(dirname "$0")/comun.sh"
construir pruebas ejecucion
export SIMULADOR_ACTIVO=false
trap 'compose_de_pruebas down --volumes --remove-orphans' EXIT
compose_de_pruebas run --rm backend-sistema sistema "$@"
